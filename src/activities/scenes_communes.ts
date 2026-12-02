// Les outils communs des scènes larges du lot E (la goutte, les déchets) : un repère de 280 × 160, comme la coupe du
// volcan ; des cibles à toucher (un bouton du SVG, avec son anneau d'indice) ; le doigt de l'indice ; un chemin à
// vitesse régulière ; une scène à étapes, dont le texte et les indices suivent l'étape en cours.
import { activable, mouvementReduit, type Geste } from "../design/marionnette";
import type { ScenePartie } from "../host";
import { emoji } from "../lexique";
import { h } from "../ui";

export const SL = { w: 280, h: 160, k: 3 };

/** Une attente dans une scène (rien avec « Réduire les animations » : tout se pose tout de suite). */
export const pause = (ms: number) => (mouvementReduit() ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, ms)));

/** Avec « Réduire les animations », chaque étape d'un voyage se pose d'un coup : on la garde un moment à l'écran, pour
 *  que l'enfant voie le chemin image par image (sans animation, rien à attendre). */
export const tenir = (ms = 1300) => (mouvementReduit() ? new Promise<void>((r) => setTimeout(r, ms)) : Promise.resolve());

/** Un chemin : des segments droits, à vitesse régulière (unités par seconde), à partir de « de » (ms). */
export function chemin(nom: string, pts: readonly (readonly [number, number])[], de: number, vitesse = 60): { gestes: Geste[]; fin: number } {
  const gestes: Geste[] = [];
  let t = de, [px, py] = pts[0];
  for (const [x, y] of pts.slice(1)) {
    const ms = Math.max(90, (Math.hypot(x - px, y - py) / vitesse) * 1000);
    gestes.push({ p: nom, de: t, a: t + ms, vers: { x, y }, courbe: "lin" });
    t += ms; px = x; py = y;
  }
  return { gestes, fin: t };
}

/** Une cible qu'on touche (le soleil, le nuage, la pompe, le gros bouton, l'aimant…) : un bouton du SVG, avec son
 *  anneau d'indice ; tant qu'elle est « aria-disabled », on ne peut pas la toucher. */
export function cible(svg: SVGSVGElement, cls: string, label: string, x: number, y: number, rx: number, ry = rx, actif = true): SVGGElement {
  svg.insertAdjacentHTML("beforeend", `<g class="sc-cible ${cls}" role="button" aria-label="${label}"${actif ? "" : ' aria-disabled="true"'}>`
    + `<ellipse class="sc-anneau" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#FFC145" stroke-width="2.4"/>`
    + `<ellipse class="hit" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="transparent"/></g>`);
  const g = svg.lastElementChild as SVGGElement;
  activable(g);
  if (!actif) g.setAttribute("tabindex", "-1"); // pas encore à toucher : hors du parcours au clavier
  return g;
}

/** Une cible qu'on vient de toucher : elle ne prend plus le doigt, et sort du parcours au clavier (le focus, s'il y
 *  est, y reste jusqu'à ce que la cible suivante s'ouvre). */
export function fermer(g: SVGGElement): void {
  g.setAttribute("aria-disabled", "true");
  g.setAttribute("tabindex", "-1");
}

/** L'étape suivante s'ouvre : sa cible devient touchable ; si l'enfant (ou VoiceOver) avait le focus sur la cible
 *  d'avant, il passe sur la nouvelle. */
export function ouvrir(de: Element, vers: SVGGElement): void {
  vers.removeAttribute("aria-disabled");
  vers.setAttribute("tabindex", "0");
  if (typeof document !== "undefined" && document.activeElement === de) vers.focus({ preventScroll: true });
}

/** Le doigt de l'indice, posé sur un point du repère (la scène doit être en position: relative). */
export function doigt(el: HTMLElement, x: number, y: number, cls = ""): HTMLElement {
  el.querySelector(".sc-doigt")?.remove();
  const f = h("span", { class: `sc-doigt ${cls}`, "aria-hidden": "true", html: emoji("👆") });
  f.style.left = `${(x / SL.w) * 100}%`; f.style.top = `${(y / SL.h) * 100}%`;
  el.appendChild(f);
  return f;
}

/** Le 4e indice : Plume dit son aide, puis l'étape se joue d'elle-même, et son explication vient après (sans la couper).
 *  La scène parle elle-même : l'hôte ne dit rien (""). */
export function aide(dire: (t: string) => Promise<void>, el: Element, t: string, faire: () => unknown): string {
  void dire(t).then(() => { if (el.isConnected) void faire(); });
  return "";
}

export interface Etape { texte: string; indice: (k: number) => string }
/** Une scène à étapes : son texte et son aide suivent l'étape en cours ; chaque étape a ses quatre indices (le 4e la
 *  joue d'elle-même). */
export function partie(nom: string, el: HTMLElement, astuce: string, fin: Promise<void>, etape: () => Etape): ScenePartie {
  let courante: Etape | null = null, k = 0;
  return {
    nom, el, astuce, fin,
    get texte() { return etape().texte; },
    indice: () => {
      const e = etape();
      if (e !== courante) { courante = e; k = 0; }
      k = Math.min(4, k + 1);
      return e.indice(k);
    },
  };
}

export const SCENES_CSS = `
.sl{position:relative;width:min(96vw,calc((100vh - var(--btn) * 2 - 170px) * 280 / 160));aspect-ratio:280/160;flex:0 0 auto;border-radius:24px;overflow:hidden;border:2px solid var(--bord,#E4D9C5);box-shadow:var(--ombre-douce,0 6px 18px rgba(39,48,67,.12))}
.sl svg{touch-action:none}
.sl .sc-cible{cursor:pointer;-webkit-tap-highlight-color:transparent}
.sl .sc-cible[aria-disabled="true"]{pointer-events:none}
.sl .sc-anneau{opacity:0;transition:opacity .3s}
.sl .sc-cible.hinted:not([aria-disabled="true"]) .sc-anneau{opacity:1}
.sl [role=button]:focus{outline:none}
.sl .sc-cible:focus-visible:not([aria-disabled="true"]) .sc-anneau{opacity:1;stroke:#12737B}
.sl .sc-doigt{position:absolute;font-size:max(40px,calc(var(--u) * 64));line-height:1;pointer-events:none;transform:translate(-30%,0);filter:drop-shadow(0 4px 6px rgba(39,48,67,.25))}
.sl .sc-doigt.sc-monte{animation:vfinger 1.8s ease-in-out 3 both}
.sl .sc-doigt.sc-tape{animation:sc-tape 1s ease-in-out 3 both}
@keyframes sc-tape{0%,100%{transform:translate(-30%,0)}50%{transform:translate(-30%,12%)}}
`;
