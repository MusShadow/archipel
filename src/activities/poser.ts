// Poser des pièces à leur place (livraison 6, lot 6) : les images d'une grille, les habitants de la tour, les clés du coffre, ce
// qu'on range sur l'étagère. On glisse au doigt ; ou bien on touche la pièce, puis la place, ou la place, puis la pièce (petits
// doigts, clavier, VoiceOver).
//
// Une place prend le doigt un peu au-delà de son dessin (la marge d'un doigt d'enfant) ; entre deux places, la plus proche. Un
// doigt qui a à peine tremblé a touché la pièce, il ne l'a pas glissée ; mais s'il est allé plus loin avant de la reposer où elle
// était, l'enfant a changé d'avis : rien ne se passe. Un deuxième doigt posé pendant un glissement ne compte pas ; une main déjà
// posée sur l'écran n'empêche pas l'autre de glisser.
import { h, sleep } from "../ui";
import { mouvementReduit } from "../design/marionnette";

export interface OptionsPoser {
  /** les pièces à prendre, et les places où les poser (relues à chaque geste : une place remplie n'en est plus une) */
  pieces: () => readonly HTMLElement[]; places: () => readonly HTMLElement[];
  /** une pièce est posée sur une place ; sans place : une pièce touchée, en mode direct */
  poser: (piece: HTMLElement, place: HTMLElement | null) => void;
  /** toucher une pièce la pose tout de suite, à la place suivante (l'étagère) */
  direct?: boolean;
  /** une pièce vient d'être choisie (touchée), ou prise pour être glissée : dire son nom ; une place touchée la première : le sien */
  choisie?: (piece: HTMLElement) => void; prise?: (piece: HTMLElement) => void; visee?: (place: HTMLElement) => void;
  /** peut-on poser maintenant ? (une animation joue, l'exercice est fini) */
  actif?: () => boolean;
}
export interface Poseur { /** rien n'est choisi */ relacher: () => void }

const BOUGE = 8;       // px : en dessous, le doigt n'a pas glissé
const TOUT_PRES = 34;  // px : tant que le doigt n'est pas allé plus loin, la pièce a été touchée, pas glissée
const MARGE = 26;      // px autour d'une place
const milieu = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2] as const;

/** La place sous le doigt : celle dont le bord est à moins d'une marge, la plus proche par son milieu. */
export function placeSous(places: readonly HTMLElement[], x: number, y: number): HTMLElement | null {
  let mieux: HTMLElement | null = null, d0 = Infinity;
  for (const p of places) {
    const r = p.getBoundingClientRect();
    if (!r.width || x < r.left - MARGE || x > r.right + MARGE || y < r.top - MARGE || y > r.bottom + MARGE) continue;
    const [cx, cy] = milieu(r), d = Math.hypot(x - cx, y - cy);
    if (d < d0) { mieux = p; d0 = d; }
  }
  return mieux;
}

/** Fait voler une image d'un endroit à un autre (la pièce qui se pose d'elle-même). */
export async function voler(de: HTMLElement, vers: HTMLElement, html = de.innerHTML, ms = 360): Promise<void> {
  const a = de.getBoundingClientRect(), b = vers.getBoundingClientRect();
  if (mouvementReduit() || !a.width || !b.width) return;
  const g = h("span", { class: "tghost ct-vol", html, style: `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px` });
  document.body.appendChild(g);
  const [ax, ay] = milieu(a), [bx, by] = milieu(b), k = Math.min(b.width / a.width, b.height / a.height);
  const anim = g.animate?.([{ transform: "none" }, { transform: `translate(${bx - ax}px,${by - ay}px) scale(${k})` }], { duration: ms, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" });
  await Promise.race([anim?.finished.catch(() => undefined) ?? Promise.resolve(), sleep(ms + 200)]);
  g.remove();
}

export function poseur(racine: HTMLElement, o: OptionsPoser): Poseur {
  let piece: HTMLElement | null = null, place: HTMLElement | null = null, tenue: number | null = null;
  // Le navigateur envoie un clic après le doigt levé : le geste a déjà répondu. Un clic seul vient du clavier ou de VoiceOver.
  let leve = { t: -1e9, el: null as Element | null };
  const echo = (e: Event, el: Element) => leve.el === el && e.timeStamp - leve.t < 450;
  const actif = () => racine.isConnected && (o.actif?.() ?? true);
  const marquer = () => {
    for (const p of o.pieces()) { p.classList.toggle("ct-choisie", p === piece); if (!o.direct) p.setAttribute("aria-pressed", String(p === piece)); }
    for (const p of o.places()) p.classList.toggle("ct-visee", p === place);
  };
  const relacher = () => { piece = place = null; marquer(); };
  const poser = (p: HTMLElement, l: HTMLElement | null) => { relacher(); o.poser(p, l); };
  function toucher(p: HTMLElement) {
    if (!actif()) return;
    if (place) { poser(p, place); return; }
    if (o.direct) { poser(p, null); return; }
    if (piece === p) { relacher(); return; }
    piece = p; marquer(); o.choisie?.(p);
  }
  function viser(l: HTMLElement) {
    if (!actif()) return;
    if (piece) { poser(piece, l); return; }
    if (o.direct) return;
    place = place === l ? null : l; marquer(); if (place) o.visee?.(place);
  }
  function prendre(e: PointerEvent, p: HTMLElement) {
    if (e.button > 0 || tenue !== null || !actif()) return;
    e.preventDefault();
    const pid = (tenue = e.pointerId), r = p.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, k = 1.08;
    // la pièce reste sous le doigt, là où il l'a prise
    const dx = r.left - x0, dy = r.top - y0;
    let fantome: HTMLElement | null = null, sur: HTMLElement | null = null, loin = 0;
    const survoler = (l: HTMLElement | null) => { if (l === sur) return; sur?.classList.remove("ct-dessous"); sur = l; sur?.classList.add("ct-dessous"); };
    const bouge = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return;
      loin = Math.max(loin, Math.hypot(ev.clientX - x0, ev.clientY - y0));
      if (!fantome) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < BOUGE) return;
        relacher();
        fantome = h("span", { class: "tghost ct-vol", html: p.innerHTML, style: `width:${r.width}px;height:${r.height}px;transform:scale(${k})` });
        document.body.appendChild(fantome); p.classList.add("ct-prise"); o.prise?.(p);
      }
      fantome.style.left = `${ev.clientX + dx}px`; fantome.style.top = `${ev.clientY + dy}px`;
      survoler(placeSous(o.places(), ev.clientX, ev.clientY));
    };
    const fin = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return;
      for (const [t, f] of ecoutes) window.removeEventListener(t, f as EventListener);
      tenue = null;
      const l = sur, glisse = !!fantome;
      survoler(null); fantome?.remove(); p.classList.remove("ct-prise");
      leve = { t: ev.timeStamp, el: p };
      if (ev.type === "pointercancel" || !actif() || !p.isConnected) return;
      if (glisse && l) poser(p, l);
      else if (loin < TOUT_PRES) toucher(p);
    };
    const ecoutes: [string, (ev: PointerEvent) => void][] = [["pointermove", bouge], ["pointerup", fin], ["pointercancel", fin]];
    for (const [t, f] of ecoutes) window.addEventListener(t, f as EventListener);
  }
  racine.addEventListener("pointerdown", (e) => { const p = o.pieces().find((x) => x.contains(e.target as Node)); if (p) prendre(e as PointerEvent, p); });
  racine.addEventListener("click", (e) => {
    const p = o.pieces().find((x) => x.contains(e.target as Node)), l = o.places().find((x) => x.contains(e.target as Node));
    if (p) { if (!echo(e, p)) toucher(p); } else if (l) viser(l);
  });
  return { relacher };
}

export const POSER_CSS = `
.ct-piece{touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}
.ct-piece.ct-prise{opacity:.35}
.ct-piece.ct-choisie{border-color:var(--ile-enigmes-fonce,#6B4DB6);box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(140,107,224,.45),var(--ombre-douce)}
.ct-vol{display:flex;align-items:center;justify-content:center;box-sizing:border-box}
.ct-vol>*{max-width:100%;max-height:100%}
.ct-vol img{display:block;width:100%;height:100%;object-fit:contain}
`;
