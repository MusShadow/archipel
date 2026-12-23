// Ce que l'enfant voit dans le miroir de Kiki (livraison 6, lot 5) : la planche où l'on finit une moitié, la même avec un
// lac (le miroir couché), les moitiés à choisir, la planche à points, et trois scènes : le papillon qu'on plie, le canard
// et son reflet, le miroir rond à la fin d'une partie.
//
// La moitié qui manque est toujours la moitié donnée, retournée : le miroir ne ment pas, même quand l'image d'origine a un
// petit détail d'un seul côté. Quand le dessin est réussi, elle se peint sous le trait, puis la feuille se plie : le trait
// de l'enfant se pose sur l'autre moitié. Sans animation, les deux états se montrent, sans mouvement.
import { image, srcDe } from "../design/dessins";
import { mouvementReduit } from "../design/marionnette";
import { Doigt, mainPosee, type Pt } from "../doigt";
import type { ScenePartie, View } from "../host";
import { urlImage } from "../images";
import {
  CADRE_EAU, COLONNES, PAS_PAREILLES, RANGEES, cadreDe, cleDe, demiFigure, duBonCote, erreurDe, juger, modeleDe, morceauxDe, partDejaPeinte, passePartout, poseDe, remplit, reperesDe, segmentsDe,
  type Cote, type Erreur, type FigurePoints, type Sujet,
} from "../miroir";
import { Board } from "../screens/draw";
import { PlancheTrace, type EvenementTrait } from "../screens/planche";
import { sfx } from "../services";
import { raison, reussi } from "../traces";
import { h, icon } from "../ui";
import { recouverte } from "./corps_scene";
import { PHRASES_TRACE, quitterAuDepart } from "./trace_commun";

const NS = "http://www.w3.org/2000/svg";
const r1 = (n: number) => Math.round(n * 10) / 10, r2 = (n: number) => Math.round(n * 100) / 100;
const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** De quoi laisser voir une étape : plus court quand rien ne bouge. */
const temps = (ms: number, sansMouvement: number) => attendre(mouvementReduit() ? sansMouvement : ms);

// ---------- Les moitiés ----------
function plan(id: string, eau: boolean, cls: string): HTMLElement {
  const p = poseDe(id, eau), c = cadreDe(eau), pc = (v: number, l: number) => `${r2((v / l) * 100)}%`;
  return h("div", { class: `mi-plan ${cls}` }, h("img", { src: urlImage(p.image), alt: "", draggable: "false", style: `left:${pc(p.x - c.x, c.l)};top:${pc(p.y - c.y, c.h)};width:${pc(p.cote, c.l)}` }));
}
const axeSVG = (eau?: boolean) => {
  const c = cadreDe(eau), d = eau ? `M${c.x} 50H${c.x + c.l}` : `M50 ${c.y}V${c.y + c.h}`;
  return `<svg class="mi-axe" viewBox="${c.x} ${c.y} ${c.l} ${c.h}" aria-hidden="true">${eau ? "" : `<path class="mi-verre" d="${d}"/>`}<path class="mi-trait" d="${d}"/></svg>`;
};
/** Le décor d'une planche : la moitié donnée, celle qui manque (cachée jusqu'à la réussite), le miroir entre les deux. */
function decor(s: Sujet): HTMLElement[] {
  const lac = s.eau ? image("miroir/lac") : undefined, axe = h("div", { class: "mi-plan", html: axeSVG(s.eau) });
  return [...(lac ? [h("img", { class: "mi-lac", src: srcDe(lac), alt: "", draggable: "false" })] : []), plan(s.id, !!s.eau, "mi-donnee"), plan(s.id, !!s.eau, "mi-manque"), axe];
}
const classes = (s: Sujet) => ["mi-planche", ...(s.eau ? ["mi-eau"] : s.cote === "gauche" ? ["mi-gauche"] : [])];

/** Ce qu'une carte propose : la moitié retournée (juste), recopiée telle quelle, ou un reflet tourné de l'autre côté. */
export type Sens = "juste" | Erreur;
export function demiSVG(id: string, sens: Sens, cote: Cote, eau = false): string {
  const p = poseDe(id, eau), im = `<image href="${urlImage(p.image)}" x="${p.x}" y="${p.y}" width="${p.cote}" height="${p.cote}"/>`;
  const svg = (vue: string, m: string) => `<svg viewBox="${vue}" aria-hidden="true">${m ? `<g transform="matrix(${m})">${im}</g>` : im}</svg>`;
  if (eau) return sens === "copie" ? svg("7 4 86 46", "") : svg("7 50 86 46", sens === "juste" ? "1 0 0 -1 0 100" : "-1 0 0 -1 100 100");
  return (sens === "juste") === (cote === "droite") ? svg("50 3 46 94", "-1 0 0 1 100 0") : svg("4 3 46 94", "");
}

/** Le modèle, au-dessus des cartes : une moitié, et de la place pour l'autre. */
export interface Modele { el: HTMLElement; /** la bonne moitié vient compléter l'image, puis la feuille se plie */ completer: () => Promise<void>; /** une mauvaise moitié s'essaie, un instant */ essayer: (id: string, sens: Sens) => void }
export function modele(s: Sujet, label: string): Modele {
  const el = h("div", { class: `planche mi-modele ${classes(s).join(" ")}`, role: "img", "aria-label": label }, ...decor(s));
  let essai: HTMLElement | null = null;
  return {
    el,
    completer: () => { essai?.remove(); return reussite(el); },
    essayer(id, sens) {
      essai?.remove();
      const moi = essai = h("div", { class: "mi-essai", html: demiSVG(id, sens, s.cote ?? "droite", !!s.eau) });
      el.appendChild(moi);
      setTimeout(() => moi.classList.add("part"), 1500);
      setTimeout(() => moi.remove(), 1900);
    },
  };
}
/** Réussi : la moitié qui manque se peint, la feuille se plie (les deux moitiés se touchent), puis se rouvre. */
export async function reussite(el: HTMLElement): Promise<void> {
  el.classList.add("mi-peint");
  await temps(650, 700);
  el.classList.add("mi-plie");
  await temps(1300, 1100);
  el.classList.remove("mi-plie");
  await temps(1150, 500);
}

/** Une image entière, coupée par le trait du miroir (laquelle a deux moitiés pareilles ?). Repliée, sa moitié de gauche se
 *  pose sur celle de droite : on voit si elles vont ensemble. */
export function entiereSVG(id: string): string {
  const pas = PAS_PAREILLES[id], p = pas ? { image: `imagier/${pas.image}.webp`, x: 3, y: 3, cote: 94 } : poseDe(id);
  const im = `<image href="${urlImage(p.image)}" x="${p.x}" y="${p.y}" width="${p.cote}" height="${p.cote}"/>`;
  return `<svg viewBox="2 2 96 96" aria-hidden="true">${im}<svg class="mi-repli" x="50" y="2" width="48" height="96" viewBox="50 2 48 96"><rect class="mi-voile" x="50" y="2" width="48" height="96"/><g transform="matrix(-1 0 0 1 100 0)">${im}</g></svg><path class="mi-trait" d="M50 2V98"/></svg>`;
}

// ---------- Dessiner la moitié qui manque ----------
export type Guide = "fort" | "coins" | "aucun";
/** Les temps sans geste, en ms : « Continue », puis l'aide ; « Continue » sur la planche à points. */
export const RELANCES = { continue: 5000, aide: 9000, points: 6000 };
export const PHRASES = {
  deja: "Cette moitié est déjà peinte. Dessine de l'autre côté du trait.",
  dejaEau: "En haut, c'est déjà peint. Dessine dans l'eau, sous la ligne.",
  coinsLoin: "Essaie de passer par les points verts.",
  loin: "Regarde bien la moitié peinte, et essaie encore.",
  loinEau: "Regarde bien l'image en haut, et essaie encore.",
  continue: "Continue, il manque encore un morceau.",
  remplir: "Dessine seulement le bord, sans remplir.",
  // la première phrase nomme l'erreur : l'aide qui suit commence par elle
  copie: "Tu l'as dessinée dans le même sens. Dans un miroir, elle se retourne.",
  copieEau: "Tu l'as dessiné à l'endroit. Dans l'eau, le haut devient le bas.",
  tourneEau: "Tu l'as tourné de l'autre côté. Dans l'eau, seul le haut devient le bas.",
  enTrop: "Ton trait va un peu trop loin. Regarde bien la moitié peinte, et recommence.",
  enTropEau: "Ton trait va un peu trop loin. Regarde bien l'image en haut, et recommence.",
  aide1: { fort: "Commence au point vert, puis suis les petits points.", coins: "Commence en haut du trait, et va d'un point vert à l'autre.", aucun: "Commence en haut du trait. Fais le même chemin que la moitié peinte, mais retourné." },
  aide1Eau: { fort: "Commence au point vert, puis suis les petits points.", coins: "Commence au bord de l'eau, et va d'un point vert à l'autre.", aucun: "Commence au bord de l'eau. Ce qui monte en haut descend dans l'eau." },
  aide2: { aucun: "Voici des points pour t'aider. Passe par chaque point.", coins: "Voici le chemin, en petits points. Suis-le avec ton doigt.", fort: "Regarde Kiki faire le début, puis continue." },
  aide3: "Regarde bien Kiki, puis fais pareil.",
  aide4: "Suis le crayon de Kiki avec ton doigt.",
} as const;
export interface Seance { planche: PlancheTrace; sujet: Sujet; guide: Guide; fini: boolean; /** ce que dit et montre Plume, de 1 à 4 */ aide: (etape: number) => string }
const SEANCES = new WeakMap<HTMLElement, Seance>();
export const seanceDe = (stage: HTMLElement) => SEANCES.get(stage) ?? null;
const longueur = (t: readonly Pt[]) => t.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0), 0);
/** Un essai raté : ce que dit l'appli, et le rappel qui ouvre l'aide de Plume si l'hôte en donne une à la place. */
export type Rater = (texte: string, rappel: string) => void;
const premierePhrase = (t: string) => t.slice(0, t.indexOf(". ") + 1) || t;

export function dessiner(view: View, zone: HTMLElement, o: { sujet: Sujet; guide: Guide; tol: number; demo?: boolean; label: string; rater?: Rater }): Seance {
  const s = o.sujet, planche = new PlancheTrace({ label: o.label });
  planche.tracerPendantDemo = true;
  planche.tolMinPx = 44;
  planche.need = 0.65;
  planche.trait = 3.4;
  planche.utile = (pts) => { const m = duBonCote(s, pts); return m.length || partDejaPeinte(s, pts) <= 0.6 ? m : null; };
  planche.tol = o.tol;
  planche.el.classList.add(...classes(s));
  planche.el.prepend(...decor(s));
  const points = document.createElementNS(NS, "svg"), c = cadreDe(s.eau), reperes = reperesDe(s);
  points.setAttribute("viewBox", `${c.x} ${c.y} ${c.l} ${c.h}`); points.setAttribute("class", "mi-reperes"); points.setAttribute("aria-hidden", "true");
  points.innerHTML = reperes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i ? 2.7 : 3.6}"/>`).join("");
  planche.el.appendChild(points);
  zone.appendChild(planche.el);
  // essai : tout ce que l'enfant a tracé depuis la feuille blanche, même ce qui s'est effacé (l'erreur se lit sur l'ensemble)
  let essai: Pt[][] = [], loinDeSuite = 0, minuteur: ReturnType<typeof setTimeout> | null = null;
  const eteindre = () => points.querySelectorAll(".vu").forEach((x) => x.classList.remove("vu"));
  const montrerGuide = (g: Guide) => {
    seance.guide = g;
    planche.el.classList.toggle("mi-coins", g === "coins");
    planche.changerGuide(g === "fort" ? "fort" : "aucun");
  };
  const seance: Seance = {
    planche, sujet: s, guide: o.guide, fini: false,
    aide(etape) {
      const reste = () => planche.glyphe!.prims.map((_, i) => i).filter((i) => !planche.faits[i]);
      if (etape <= 1) { planche.el.classList.add("tr-allume"); return (s.eau ? PHRASES.aide1Eau : PHRASES.aide1)[seance.guide]; }
      if (etape === 2) {
        // un repère de plus : rien, puis des points, puis le chemin, puis le début montré par Kiki
        const avant = seance.guide;
        if (avant === "fort") void planche.demo(reste().slice(0, 1)); else montrerGuide(avant === "aucun" ? "coins" : "fort");
        return PHRASES.aide2[avant];
      }
      if (seance.guide !== "fort") montrerGuide("fort");
      void planche.demo(reste());
      return etape >= 4 ? PHRASES.aide4 : PHRASES.aide3;
    },
  };
  const arreter = () => { if (minuteur) clearTimeout(minuteur); minuteur = null; };
  // la feuille s'efface, l'hôte compte l'essai ; s'il n'a pas déjà donné une aide, le crayon remontre
  const rater: Rater = o.rater ?? ((texte) => view.answer(false, null, texte));
  const rate = (texte: string, rappel = premierePhrase(texte), remontrer = false) => {
    essai = []; loinDeSuite = 0; eteindre();
    planche.effacer(); planche.actif = true;
    const aides = view.hintStep();
    rater(texte, rappel);
    if (remontrer && view.hintStep() === aides && planche.el.isConnected && seance.guide === "fort") void planche.demo();
  };
  // un temps sans dessiner : Plume dit de continuer, puis montre ce qui reste (cela compte comme une aide)
  const relancer = (n = 0) => {
    arreter();
    minuteur = setTimeout(() => {
      if (!planche.el.isConnected || seance.fini) return;
      if (planche.enDemo || recouverte(planche.el)) { relancer(n); return; }
      if (n === 0) { void view.say(PHRASES.continue); relancer(1); } else if (seance.guide !== "fort") view.aide?.(3);
    }, n ? RELANCES.aide : RELANCES.continue);
  };
  const loin = () => (seance.guide === "fort" ? PHRASES_TRACE.loinFort : seance.guide === "coins" ? PHRASES.coinsLoin : s.eau ? PHRASES.loinEau : PHRASES.loin);
  planche.onDebut = arreter;
  planche.onPoint = (p) => {
    if (seance.guide !== "coins") return;
    const pres = Math.max(6, planche.tolEff * 0.6);
    reperes.forEach(([x, y], i) => { if (Math.hypot(p[0] - x, p[1] - y) <= pres) points.children[i].classList.add("vu"); });
  };
  planche.onTrait = (ev: EvenementTrait) => {
    if (seance.fini) return;
    const t = ev.trait.pts;
    if (longueur(t) < 4) return; // un doigt posé, sans dessiner
    if (partDejaPeinte(s, t) > 0.6 && !ev.nouveaux.length) { sfx.soft(); void view.say(s.eau ? PHRASES.dejaEau : PHRASES.deja); return; }
    const utile = duBonCote(s, t), encre = planche.encre.flatMap((x) => duBonCote(s, x.pts));
    if (!utile.length) { if (encre.length) relancer(); return; } // il a longé le miroir : rien de faux, rien à dire
    essai.push(...utile);
    const erreur = erreurDe(s, essai);
    if (erreur) { rate(s.eau ? (erreur === "copie" ? PHRASES.copieEau : PHRASES.tourneEau) : PHRASES.copie); return; }
    if (ev.loin) {
      if (++loinDeSuite >= 3) rate(loin(), "", true); else { sfx.soft(); void view.say(loin()); }
      return;
    }
    loinDeSuite = 0;
    if (remplit(s, encre)) { rate(PHRASES.remplir); return; }
    if (ev.nouveaux.length) sfx.hop();
    if (!ev.fini) { relancer(); return; }
    // sans petits points à suivre, un simple demi-rond peut passer partout : il ne finit pas une étoile
    if (reussi(ev.note!) && !(seance.guide !== "fort" && passePartout(s, encre))) {
      seance.fini = true;
      planche.desactiver();
      view.finJouee?.(reussite(planche.el));
      view.answer(true, planche.el);
      return;
    }
    const r = raison(ev.note!);
    if (r === "gribouillis") rate(PHRASES.remplir); else if (r === "en-trop") rate(s.eau ? PHRASES.enTropEau : PHRASES.enTrop); else rate(loin(), "");
  };
  SEANCES.set(view.stage, seance);
  quitterAuDepart(view, planche, () => { arreter(); if (SEANCES.get(view.stage) === seance) SEANCES.delete(view.stage); });
  planche.montrer(modeleDe(s, o.tol), "aucun");
  montrerGuide(o.guide);
  planche.actif = true;
  if (o.demo) void planche.demo();
  return seance;
}

// ---------- La planche à points (niveau 6) ----------
export const PHRASES_POINTS = {
  compte: "Compte les points depuis le trait, puis compte pareil de l'autre côté.",
  copie: "Tu as fait la même moitié, sans la retourner. Pars du trait, et compte les points.",
  deja: PHRASES.deja,
  remplir: PHRASES.remplir,
  continue: PHRASES.continue,
  aide1: "Pars du point vert. Regarde où va le premier trait, et compte les points.",
  aide2: "J'ai écrit les nombres. Va jusqu'au point qui brille.",
  aide2Trait: "Reviens sur le trait, jusqu'au point qui brille.",
  aide3: PHRASES.aide3,
  aide4: PHRASES.aide4,
} as const;
/** Un carreau, et le tour de la planche (en unités du dessin) : sur un iPad de 11 pouces, un carreau fait 78 px. */
export const PAS = 14, MARGE = 9, COTE_POINTS = 2 * COLONNES * PAS + 2 * MARGE;
const HAUT = (COTE_POINTS - RANGEES * PAS) / 2;
const enX = (x: number) => r1(MARGE + (x + COLONNES) * PAS), enY = (y: number) => r1(HAUT + y * PAS);
export interface SeancePoints { el: HTMLElement; fini: boolean; aide: (etape: number) => string; detruire: () => void }
const POINTS = new WeakMap<HTMLElement, SeancePoints>();
export const pointsDe = (stage: HTMLElement) => POINTS.get(stage) ?? null;
export function planchePoints(view: View, zone: HTMLElement, f: FigurePoints, cote: Cote, label: string, rater: Rater = (texte) => view.answer(false, null, texte)): SeancePoints {
  const donnee = demiFigure(f, cote === "droite" ? "gauche" : "droite"), but = demiFigure(f, cote), morceaux = segmentsDe(but).flatMap(morceauxDe), cles = morceaux.map(cleDe);
  const ligne = (pts: readonly Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${enX(x)} ${enY(y)}`).join("");
  const forme = (pts: readonly Pt[]) => `${ligne(pts)}Z`, rond = ([x, y]: Pt, r: number, cls: string) => `<circle class="${cls}" cx="${enX(x)}" cy="${enY(y)}" r="${r}"/>`;
  const grille: string[] = [];
  for (let x = -COLONNES; x <= COLONNES; x++) for (let y = 0; y <= RANGEES; y++) grille.push(rond([x, y], 1.35, "mi-point"));
  const svg = (cls: string, corps: string) => `<svg class="mi-couche ${cls}" viewBox="0 0 ${COTE_POINTS} ${COTE_POINTS}" aria-hidden="true">${corps}</svg>`;
  const el = h("div", { class: `planche mi-points${cote === "gauche" ? " mi-gauche" : ""}`, role: "img", "aria-label": label, html:
    svg("", `<path class="mi-forme" d="${forme(donnee)}"/><path class="mi-bord" d="${ligne(donnee)}"/><g>${grille.join("")}</g>`)
    + svg("mi-autre", `<path class="mi-forme" d="${forme(but)}"/><path class="mi-bord" d="${ligne(but)}"/>`)
    + svg("mi-encre", `<g class="mi-faits"></g><g class="mi-faux"></g><path class="mi-doigt" d=""/>`)
    + svg("mi-dessus", `<path class="mi-verre" d="M${enX(0)} 0V${COTE_POINTS}"/><path class="mi-trait" d="M${enX(0)} 0V${COTE_POINTS}"/><g class="mi-aide"></g><g class="mi-depart"></g>`) });
  const q = <T extends Element>(sel: string) => el.querySelector(sel) as T;
  const faits = new Set<string>();
  let fauxDeSuite = 0, minuteur: ReturnType<typeof setTimeout> | null = null, jeton = 0, choisi: Pt | null = null;
  const prochain = () => cles.findIndex((k) => !faits.has(k));
  // d'où repartir : le début du premier morceau qui manque (le point vert)
  const depart = (): Pt | null => { const k = prochain(); return k < 0 ? null : morceaux[k][0]; };
  const peindre = () => {
    q(".mi-faits").innerHTML = morceaux.filter((_, i) => faits.has(cles[i])).map((s) => `<path d="${ligne(s)}"/>`).join("");
    const d = choisi ?? depart();
    q(".mi-depart").innerHTML = d ? rond(d, 3, "pl-depart") : "";
  };
  const arreter = () => { if (minuteur) clearTimeout(minuteur); minuteur = null; };
  // jusqu'où va le trait qui part de là, sans tourner : le coin suivant de la figure
  const coinSuivant = (): Pt | null => { const k = prochain(); if (k < 0) return null; for (const [a, b] of segmentsDe(but)) if (morceauxDe([a, b]).some((m) => cleDe(m) === cles[k])) return b; return null; };
  async function crayon() {
    const moi = ++jeton, aide = q<SVGGElement>(".mi-aide"), pts = but, L = segmentsDe(pts);
    aide.innerHTML = `<path class="mi-pointille" d="${ligne(pts)}"/><path class="pl-demo-trait" d=""/><circle class="pl-crayon" r="3.4"/>`;
    const trace = aide.children[1], rondKiki = aide.children[2];
    let d = `M${enX(pts[0][0])} ${enY(pts[0][1])}`;
    const poser = (x: number, y: number) => { rondKiki.setAttribute("cx", String(enX(x))); rondKiki.setAttribute("cy", String(enY(y))); trace.setAttribute("d", `${d}L${enX(x)} ${enY(y)}`); };
    if (mouvementReduit()) { trace.setAttribute("d", ligne(pts)); rondKiki.remove(); return; }
    for (const [a, b] of L) {
      const ms = 260 * Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])), t0 = performance.now();
      await new Promise<void>((res) => { const pas = () => { if (moi !== jeton || !el.isConnected) return res(); const u = Math.min(1, (performance.now() - t0) / ms); poser(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (u < 1) requestAnimationFrame(pas); else res(); }; pas(); });
      if (moi !== jeton || !el.isConnected) return;
      d += `L${enX(b[0])} ${enY(b[1])}`;
      await attendre(180);
    }
    rondKiki.remove(); trace.remove();
  }
  const seance: SeancePoints = {
    el, fini: false,
    detruire: () => { arreter(); jeton++; doigt.detruire(); },
    aide(etape) {
      // le point vert revient là où il manque un trait : c'est de lui que parle l'aide
      choisi = null; peindre();
      if (etape <= 1) { el.classList.add("tr-allume"); return PHRASES_POINTS.aide1; }
      if (etape === 2) {
        // les nombres, des deux côtés, sur la rangée du coin à atteindre (aucun s'il est sur le trait du miroir)
        const b = coinSuivant(), n = Math.abs(b?.[0] ?? 0);
        if (b) {
          const nombres = Array.from({ length: n }, (_, i) => [i + 1, -(i + 1)]).flat().map((x) => `<g class="mi-nombre"><circle cx="${enX(x)}" cy="${enY(b[1])}" r="4.6"/><text x="${enX(x)}" y="${enY(b[1]) + 2.3}">${Math.abs(x)}</text></g>`).join("");
          q(".mi-aide").innerHTML = `${nombres}${rond(b, 6.6, "mi-but")}`;
        }
        return n ? PHRASES_POINTS.aide2 : PHRASES_POINTS.aide2Trait;
      }
      void crayon();
      return etape === 3 ? PHRASES_POINTS.aide3 : PHRASES_POINTS.aide4;
    },
  };
  const rate = (texte: string) => { fauxDeSuite = 0; rater(texte, texte === PHRASES_POINTS.compte ? "" : premierePhrase(texte)); };
  // une fois, l'appli le dit ; deux fois de suite, c'est un essai
  const redit = (texte: string) => { if (++fauxDeSuite >= 2) rate(texte); else { sfx.soft(); void view.say(texte); } };
  const versPoints = (e: { clientX: number; clientY: number }): Pt => {
    const r = el.getBoundingClientRect(), u = ((e.clientX - r.left) / (r.width || 1)) * COTE_POINTS, v = ((e.clientY - r.top) / (r.height || 1)) * COTE_POINTS;
    return [(u - MARGE) / PAS - COLONNES, (v - HAUT) / PAS];
  };
  const encre = (t: readonly Pt[]) => { q(".mi-doigt").setAttribute("d", t.map(([x, y], i) => `${i ? "L" : "M"}${enX(x)} ${enY(y)}`).join("")); };
  function juge(t: Pt[]) {
    const j = juger(f, cote, t), avant = faits.size;
    j.bons.forEach((k) => faits.add(k));
    choisi = null;
    if (faits.size > avant) { sfx.hop(); jeton++; q(".mi-aide").innerHTML = ""; }
    peindre();
    if (faits.size >= new Set(cles).size) {
      seance.fini = true; jeton++;
      q(".mi-aide").innerHTML = "";
      view.finJouee?.(reussite(el));
      view.answer(true, el);
      return;
    }
    if (j.gribouillis) { redit(PHRASES_POINTS.remplir); return; }
    if (j.faux.length) {
      // les morceaux faux restent un instant, en gris, puis s'effacent
      const g = q<SVGGElement>(".mi-faux"), moi = document.createElementNS(NS, "path");
      moi.setAttribute("d", j.faux.map(ligne).join("")); g.appendChild(moi);
      setTimeout(() => moi.classList.add("part"), 900); setTimeout(() => moi.remove(), 1300);
      if (j.copie) rate(PHRASES_POINTS.copie); else redit(PHRASES_POINTS.compte);
      return;
    }
    if (faits.size > avant) fauxDeSuite = 0;
    else if (t.filter((p) => (cote === "droite" ? p[0] < -0.5 : p[0] > 0.5)).length > 0.6 * t.length) { sfx.soft(); void view.say(PHRASES_POINTS.deja); return; }
    minuteur = setTimeout(() => { if (el.isConnected && !seance.fini && !recouverte(el)) void view.say(PHRASES_POINTS.continue); }, RELANCES.points);
  }
  const doigt = new Doigt(el, {
    vers: versPoints, actif: () => !seance.fini, pas: 0.04, annulerSiCoupe: true,
    preferer: (_p, _i, t, quand) => mainPosee({ ...t, pts: t.pts.map(([x, y]) => [x * 80, y * 80] as Pt) }, quand),
    debut: () => arreter(),
    point: (t) => encre(t.pts),
    annule: () => encre([]),
    fin: (t) => {
      encre([]);
      if (seance.fini) return;
      const bout = t.pts[t.pts.length - 1], court = Math.max(...t.pts.map((p) => Math.hypot(p[0] - t.pts[0][0], p[1] - t.pts[0][1]))) < 0.4;
      if (!court) { juge(t.pts); return; }
      // toucher les points l'un après l'autre : le premier choisit d'où l'on part (sauf si c'est déjà le coin suivant) ; du
      // point vert au point touché, le trait se tire tout droit
      const p: Pt = [Math.round(bout[0]) + 0, Math.round(bout[1]) + 0];
      if (Math.abs(p[0]) > COLONNES || p[1] < 0 || p[1] > RANGEES || Math.hypot(bout[0] - p[0], bout[1] - p[1]) > 0.48) return;
      const de = choisi ?? depart(), suite = coinSuivant(), meme = (a: Pt | null) => !!a && a[0] === p[0] && a[1] === p[1];
      if (!de || meme(de) || (choisi === null && !meme(suite))) { choisi = p; sfx.tap(); peindre(); return; }
      juge([de, p]);
      // on repart de là, sauf d'un bout de la figure : de ce côté, il n'y a plus rien à relier
      if (!seance.fini && faits.size && but.slice(1, -1).some((b) => meme(b)) && prochain() >= 0) { choisi = p; peindre(); }
    },
  });
  zone.appendChild(el);
  POINTS.set(view.stage, seance);
  peindre();
  return seance;
}

// ---------- Les scènes ----------
interface Dire { (t: string): Promise<void> }
export const PAPILLON = {
  texte: "Voici un papillon sur une feuille. Plie la feuille sur le trait, avec ton doigt.",
  oui: "Les deux moitiés vont ensemble, comme dans un miroir !",
  encore: "Pose ton doigt sur une aile, et glisse jusqu'à l'autre aile.",
  fin: "Regarde : quand tu plies et déplies, il bat des ailes !",
};
const boutonFini = (label: string, action: () => void) => { const b = h("button", { type: "button", class: "round ok es-suite", "aria-label": label, html: icon("check", "#fff", 3) }); b.addEventListener("click", action); return b; };
/** Avant la première question : une feuille, un papillon, et le doigt qui la plie. Les deux moitiés se touchent. */
export function papillon(dire: Dire): ScenePartie {
  let finir: () => void = () => {}, fini = false, angle = 0;
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const s: Sujet = { id: "papillon" }, el = h("div", { class: `planche mi-lecon ${classes(s).join(" ")} mi-peint`, role: "img", "aria-label": "Un papillon sur une feuille, avec un trait au milieu" }, ...decor(s));
  const aile = el.querySelector<HTMLElement>(".mi-manque")!;
  const poser = (a: number) => { angle = Math.max(0, Math.min(180, a)); aile.style.transform = `rotateY(${r1(180 - angle)}deg)`; };
  const aller = async (a: number) => {
    aile.classList.add("glisse");
    poser(a);
    await temps(420, 0);
    aile.classList.remove("glisse");
  };
  // plié une fois, c'est compris : la feuille se rouvre, et le papillon bat des ailes pendant que l'appli le dit
  const plie = async () => {
    sfx.success(); await dire(PAPILLON.oui);
    if (!el.isConnected || fini) return;
    await aller(0);
    const dit = dire(PAPILLON.fin);
    for (let k = 0; k < 3 && el.isConnected && !mouvementReduit(); k++) { await aller(110); await aller(0); }
    await dit;
    finir();
  };
  let occupe = false, x0 = 0, a0 = 0;
  const jouer = async (f: () => Promise<void>) => { occupe = true; await f(); occupe = false; };
  const doigt = new Doigt(el, {
    vers: (e) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / (r.width || 1)) * 100, ((e.clientY - r.top) / (r.height || 1)) * 100]; },
    actif: () => !occupe && !fini, preferer: (_p, _i, t, quand) => mainPosee(t, quand),
    debut: (t) => { x0 = t.pts[0][0]; a0 = angle; },
    // une largeur d'aile à l'autre fait un demi-tour, dans un sens ou dans l'autre
    point: (_t, _a, b) => poser(a0 + (Math.abs(b[0] - x0) / 60) * 180),
    fin: (t) => {
      const touche = Math.hypot(t.pts[t.pts.length - 1][0] - x0, t.pts[t.pts.length - 1][1] - t.pts[0][1]) < 4;
      void jouer(async () => { if (touche || angle > 55) { sfx.hop(); await aller(180); await temps(250, 500); await plie(); } else await aller(0); });
    },
  });
  const bouton = boutonFini("J'ai fini de plier", () => { sfx.tap(); finir(); });
  void fin.then(() => doigt.detruire());
  return {
    nom: "papillon-plie", el: h("div", { class: "es-cadre es-visite mi-scene" }, el, bouton), fin, texte: PAPILLON.texte,
    astuce: "pliez une vraie feuille sur une tache de peinture : les deux côtés seront pareils.",
    indice(etape) {
      if (etape >= 4) { if (!occupe) void jouer(async () => { await aller(180); await temps(400, 700); await plie(); }); return ""; }
      if (etape >= 2 && !occupe) void jouer(async () => { await aller(70); await aller(0); });
      return PAPILLON.encore;
    },
  };
}

export const REFLET_SCENE = {
  texte: "Voici un canard sur l'eau. Promène-le avec ton doigt, et regarde son reflet.",
  oui: "Quand il avance, son reflet avance avec lui. Maintenant, fais-le voler vers le haut.",
  haut: "Quand il monte, son reflet descend : l'eau est un miroir couché !",
  encore: "Pose ton doigt sur le canard, et fais-le voler vers le haut.",
};
/** Avant le premier reflet : le canard suit le doigt, et son reflet le suit, à l'envers. */
export function reflet(dire: Dire): ScenePartie {
  let finir: () => void = () => {}, fini = false, x = 0, y = 0, parle = false;
  const vus = new Set<"cote" | "haut">();
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const p = poseDe("canard", true), W = CADRE_EAU, lac = image("miroir/lac"), k = 0.64;
  // plus petit que sur la planche : il a la place de s'envoler
  const im = `<image href="${urlImage(p.image)}" x="${r2(50 + (p.x - 50) * k)}" y="${r2(50 + (p.y - 50) * k)}" width="${r2(p.cote * k)}" height="${r2(p.cote * k)}"/>`;
  const el = h("div", { class: "planche mi-planche mi-eau mi-lecon", role: "img", "aria-label": "Un canard sur l'eau, et son reflet", html:
    `${lac ? `<img class="mi-lac" src="${srcDe(lac)}" alt="" draggable="false">` : ""}<svg class="mi-couche" viewBox="${W.x} ${W.y} ${W.l} ${W.h}" aria-hidden="true"><defs><clipPath id="mi-ciel"><rect x="${W.x}" y="0" width="${W.l}" height="50"/></clipPath><clipPath id="mi-onde"><rect x="${W.x}" y="50" width="${W.l}" height="50"/></clipPath></defs>`
    + `<g clip-path="url(#mi-onde)"><g class="mi-ombre" transform="matrix(1 0 0 -1 0 100)">${im}</g></g><g clip-path="url(#mi-ciel)"><g class="mi-canard">${im}</g></g></svg>` });
  const canard = el.querySelector(".mi-canard")!, ombre = el.querySelector(".mi-ombre")!;
  const poser = (nx: number, ny: number) => {
    x = Math.max(-40, Math.min(40, nx)); y = Math.max(-21, Math.min(0, ny));
    canard.setAttribute("transform", `translate(${r1(x)} ${r1(y)})`); ombre.setAttribute("transform", `matrix(1 0 0 -1 ${r1(x)} ${r1(100 - y)})`);
  };
  const glisse = (nx: number, ny: number, ms: number) => new Promise<void>((res) => {
    if (mouvementReduit()) { poser(nx, ny); res(); return; }
    const [ax, ay, t0] = [x, y, performance.now()];
    const pas = () => { if (!el.isConnected) return res(); const u = Math.min(1, (performance.now() - t0) / ms), k = u * u * (3 - 2 * u); poser(ax + (nx - ax) * k, ay + (ny - ay) * k); if (u < 1) requestAnimationFrame(pas); else res(); };
    requestAnimationFrame(pas);
  });
  const dit = async () => {
    if (parle || fini) return;
    parle = true;
    if (vus.has("haut")) { sfx.success(); await dire(REFLET_SCENE.haut); if (el.isConnected) finir(); } else if (vus.has("cote")) await dire(REFLET_SCENE.oui);
    parle = false;
    if (!fini && vus.has("haut")) void dit();
  };
  let depart: Pt = [0, 0], pose: Pt = [0, 0];
  const doigt = new Doigt(el, {
    vers: (e) => { const r = el.getBoundingClientRect(); return [W.x + ((e.clientX - r.left) / (r.width || 1)) * W.l, ((e.clientY - r.top) / (r.height || 1)) * W.h]; },
    actif: () => !fini, preferer: (_p, _i, t, quand) => mainPosee(t, quand),
    debut: (t) => { depart = [x, y]; pose = t.pts[0]; },
    // sur le canard, il suit le doigt ; sur son reflet aussi, à l'envers
    point: (_t, _a, b) => { const s = pose[1] > 50 ? -1 : 1; poser(depart[0] + b[0] - pose[0], depart[1] + s * (b[1] - pose[1])); if (Math.abs(x - depart[0]) > 14) vus.add("cote"); if (y < -12) vus.add("haut"); },
    fin: () => { if (vus.size) void dit(); if (y < 0) void glisse(x, 0, 420); },
  });
  const bouton = boutonFini("J'ai fini de promener le canard", () => { sfx.tap(); finir(); });
  void fin.then(() => doigt.detruire());
  return {
    nom: "reflet-canard", el: h("div", { class: "es-cadre es-visite mi-scene mi-large" }, el, bouton), fin, texte: REFLET_SCENE.texte,
    astuce: "au bord d'une flaque ou d'un bassin, cherchez ensemble les reflets : le haut est en bas.",
    indice(etape) {
      if (etape >= 4) { void glisse(x, -20, 700).then(async () => { vus.add("haut"); await dit(); }); return ""; }
      if (etape >= 2) void glisse(x, -16, 600).then(() => glisse(x, 0, 500));
      return REFLET_SCENE.encore;
    },
  };
}

export const ROND = {
  texte: "Un miroir magique ! Dessine avec ton doigt : il recopie ton trait tout autour.",
  oui: "Continue si tu veux. Quand ton dessin te plaît, touche la coche verte.",
  encore: "Fais glisser ton doigt dans le rond : une ligne, un rond, ce que tu veux.",
};
const CRAYONS = ["#3D8BEA", "#E85D9A", "#34B37A", "#FF7F50", "#8C6BE0"];
/** À la fin d'une partie : un miroir rond où chaque trait se répète quatre fois. Rien n'est noté, l'enfant s'arrête quand il
 *  veut ; à chaque trait, le crayon change de couleur. */
export function miroirRond(dire: Dire, couleur = 0): ScenePartie {
  let finir: () => void = () => {}, fini = false, traits = 0;
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; board.enabled = false; r(); } }; });
  const board = new Board(), cadre = image("miroir/cadre-rond");
  board.enabled = true; board.mirror = 4; board.pen = { color: CRAYONS[couleur % CRAYONS.length], width: 3 };
  board.onStrokeEnd = () => {
    sfx.hop();
    board.pen = { ...board.pen, color: CRAYONS[(couleur + ++traits) % CRAYONS.length] };
    if (traits === 2) void dire(ROND.oui);
  };
  board.el.setAttribute("role", "img"); board.el.setAttribute("aria-label", "Le miroir rond, où chaque trait se répète");
  const el = h("div", { class: "mi-rond" }, board.el, cadre ? h("img", { class: "mi-cadre", src: srcDe(cadre), alt: "", draggable: "false" }) : null);
  void fin.then(async () => { await attendre(400); board.destroy(); });
  return {
    nom: "miroir-rond", el: h("div", { class: "es-cadre es-visite mi-scene" }, el, boutonFini("J'ai fini mon dessin", () => { sfx.sticker(); finir(); })), fin, texte: ROND.texte,
    astuce: "dessinez-y chacun votre tour, un trait à la fois.",
    indice(etape) { if (etape >= 4) { finir(); return ""; } return ROND.encore; },
  };
}

export const MIROIR_SCENE_CSS = `
.mi-planche,.mi-points{perspective:1500px}
.mi-plan,.mi-lac,.mi-couche,.mi-reperes{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit}
.mi-lac{object-fit:cover}
.mi-plan img{position:absolute;display:block;aspect-ratio:1;max-width:none}
.mi-axe{position:absolute;inset:0;width:100%;height:100%}
.mi-verre{stroke:#BFE0EA;stroke-width:2.6;fill:none}
.mi-trait{stroke:#5B6475;stroke-width:.8;stroke-dasharray:2.4 2;fill:none}
.mi-eau .mi-trait{stroke:#4E8FA6;stroke-dasharray:none}
.mi-donnee,.mi-manque{clip-path:inset(0 50% 0 0)}
.mi-eau .mi-donnee,.mi-eau .mi-manque{clip-path:inset(0 0 50% 0)}
.mi-manque{transform:rotateY(180deg);opacity:0;background:rgba(255,253,248,.6);transition:opacity .35s ease-out,transform .6s ease-in-out}
.mi-gauche .mi-donnee{transform:rotateY(180deg)}
.mi-gauche .mi-manque{transform:rotateY(0)}
.mi-eau .mi-manque{transform:rotateX(-180deg);background:none}
.mi-eau .mi-manque img{opacity:.8}
.mi-peint .mi-manque{opacity:1}
.mi-plie .mi-manque{transform:rotateY(0)}
.mi-gauche.mi-plie .mi-manque{transform:rotateY(180deg)}
.mi-eau.mi-plie .mi-manque{transform:rotateX(0)}
.mi-planche .pl-encre{transition:transform .6s ease-in-out}
.mi-plie .pl-encre{transform:rotateY(-180deg)}
.mi-gauche.mi-plie .pl-encre{transform:rotateY(180deg)}
.mi-eau.mi-plie .pl-encre{transform:rotateX(180deg)}
/* le modèle du tracé : ni corps pâle ni flèches, la moitié peinte suffit ; tout s'efface quand l'image se peint */
.mi-planche .pl-corps{display:none}
.mi-planche .pl-svg{transition:opacity .3s ease-out}
.mi-peint .pl-svg,.mi-peint .mi-reperes{opacity:0}
.mi-planche .pl-faits{stroke-width:4}
.mi-eau .pl-points,.mi-eau .pl-points .pl-courant,.mi-eau .pl-fleche{stroke:#2E4A63}
.mi-reperes{display:none}
.mi-coins .mi-reperes{display:block}
.mi-reperes circle{fill:#23824A;stroke:#fff;stroke-width:1;transform-box:fill-box;transform-origin:center;transition:transform .3s ease-out}
.mi-reperes .vu{fill:#B86E00;transform:scale(.72)}
.tr-allume .mi-reperes circle:first-child{transform:scale(1.4)}
/* les cartes : des moitiés debout, ou couchées sous l'eau */
.mi-trouver{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(16px,calc(var(--u) * 34))}
.mi-modele{flex:none;width:max(270px,calc(var(--u) * 460))}
.mi-modele.mi-eau{width:max(320px,calc(var(--u) * 560));aspect-ratio:1.3}
.mi-cartes{display:flex;gap:max(12px,calc(var(--u) * 20))}
.mi-carte{padding:max(6px,calc(var(--u) * 10));width:max(96px,calc(var(--u) * 172));aspect-ratio:.52;display:flex;align-items:center;justify-content:center}
.mi-carte svg{display:block;width:100%;height:100%}
.mi-cartes.mi-eau{flex-direction:column}
.mi-eau .mi-carte{width:max(180px,calc(var(--u) * 296));aspect-ratio:1.8;background:linear-gradient(180deg,#CBE7EF,#9CCDDF);border-top:max(4px,calc(var(--u) * 6)) solid #4E8FA6}
.mi-carte.mi-entiere{width:max(150px,calc(var(--u) * 280));aspect-ratio:1}
.mi-essai{position:absolute;left:50%;top:0;width:42.6%;height:100%;pointer-events:none;transition:opacity .35s ease-out}
.mi-essai.part{opacity:0}
.mi-essai svg{display:block;width:100%;height:100%}
.mi-gauche .mi-essai{left:auto;right:50%}
.mi-eau .mi-essai{left:0;top:50%;width:100%;height:46%}
.mi-repli{opacity:0;transition:opacity .35s ease-out}
.mi-voile{fill:#FFFDF8;opacity:.72}
.plie .mi-repli{opacity:1}
/* la planche à points */
/* les points se voient aussi sur le trait : l'enfant les compte */
.mi-point{fill:#7A7568;stroke:#fff;stroke-width:.7}
.mi-forme{fill:#FFE0A8;stroke:none}
.mi-bord{fill:none;stroke:#273043;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.mi-doigt{fill:none;stroke:#273043;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:.55}
.mi-faits path{fill:none;stroke:#2B6CB8;stroke-width:3.4;stroke-linecap:round}
.mi-faux path{fill:none;stroke:#6B7280;stroke-width:2.6;stroke-dasharray:3 3;stroke-linecap:round;transition:opacity .35s ease-out}
.mi-faux .part{opacity:0}
.mi-pointille{fill:none;stroke:#6E5D47;stroke-width:2;stroke-dasharray:.1 4;stroke-linecap:round}
.mi-nombre circle{fill:#fff;stroke:#5B6475;stroke-width:.7}
.mi-nombre text{font:700 6.6px "Baloo 2",system-ui,sans-serif;fill:#273043;text-anchor:middle}
.mi-but{fill:none;stroke:#C27A00;stroke-width:1.8}
.mi-autre{opacity:0;transition:opacity .35s ease-out,transform .6s ease-in-out}
.mi-encre{transition:transform .6s ease-in-out}
.mi-points.mi-peint .mi-autre{opacity:1}
.mi-points.mi-peint .mi-depart{display:none}
.mi-points.mi-plie .mi-autre,.mi-points.mi-plie .mi-encre{transform:rotateY(-180deg)}
.mi-points.mi-gauche.mi-plie .mi-autre,.mi-points.mi-gauche.mi-plie .mi-encre{transform:rotateY(180deg)}
.mi-points .pl-depart{transform-box:fill-box;transform-origin:center;transition:transform .3s ease-out}
/* les scènes */
.mi-scene .planche{touch-action:none;width:min(100%,max(290px,calc(var(--u) * 500)))}
.mi-large .planche{width:min(100%,max(330px,calc(var(--u) * 650)));aspect-ratio:1.3}
.mi-lecon .mi-manque{transition:none}
.mi-lecon .mi-manque.glisse{transition:transform .4s ease-in-out}
.mi-ombre{opacity:.75}
.mi-rond{position:relative;width:min(100%,max(290px,calc(var(--u) * 520)));aspect-ratio:1}
.mi-rond .board{position:absolute;left:13.1%;top:13.1%;width:73.8%;border:0;border-radius:50%;box-shadow:none}
.mi-cadre{position:absolute;left:1%;top:1.6%;width:97.9%;pointer-events:none}
@media (orientation:portrait){
  .mi-trouver{flex-direction:column}
  .mi-modele{width:max(280px,calc(var(--u) * 460))}
  .mi-cartes.mi-eau{flex-direction:row}
  .mi-eau .mi-carte{width:max(104px,calc(var(--u) * 246));aspect-ratio:1.7}
  .mi-carte.mi-entiere{width:max(104px,calc(var(--u) * 240))}
}
@media (prefers-reduced-motion:reduce){.mi-manque,.mi-planche .pl-encre,.mi-planche .pl-svg,.mi-autre,.mi-encre,.mi-reperes circle,.mi-lecon .mi-manque.glisse,.mi-points .pl-depart{transition:none}}
`;
