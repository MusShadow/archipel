// Le tracé dans une activité (livraison 6, lot 1) : « J'écris avec Mona » et « Les chiffres de Basile » posent une ou
// plusieurs planches de tracé dans la scène, et ce module fait le reste : la démonstration du début, les retours au fil
// des traits, la réponse à l'hôte (view.answer), les aides de Plume (hint) et le ménage quand l'exercice s'en va.
//
// Règles :
// - capitales et chiffres (D26) : le sens est montré, jamais compté ; un trait fait à l'envers passe, et le crayon
//   remontre où il commence, sans erreur (même quand c'est le dernier trait : la réussite attend la démonstration) ;
// - cursive (D26) : le sens compte, celui d'un rond aussi ; une lettre faite à l'envers est un essai (une erreur) ;
//   et, comme le dit Éduscol, les points, barres et accents se font après le mot entier (sinon, un essai) ;
// - un trait loin du modèle s'efface sans compter ; au troisième de suite, c'est un essai, et le crayon remontre ;
// - un gribouillis, ou de l'encre qui sort du modèle, quand tous les traits sont faits : un essai, on recommence ;
// - la tolérance garde au moins TOL_MIN_PX à l'écran (une petite lettre, un mot sur une planche étroite).
import type { View } from "../host";
import { PlancheTrace, type EvenementTrait, type Guide } from "../screens/planche";
import { sfx } from "../services";
import { primD as primDe } from "../drawings";
import { noter, raison, raisonCursive, reussi, reussiCursive, type Glyphe } from "../traces";
import { sleep } from "../ui";
import { h } from "../ui";

export type Hote = "Mona" | "Basile";
/** La tolérance d'une activité ne descend pas sous 30 px à l'écran (la marge d'un doigt d'enfant) [hypothèse]. */
export const TOL_MIN_PX = 30;
/** Toutes les phrases du tracé, pour un hôte (la voix les enregistre toutes : voiceLines des activités). */
export const phrasesTrace = (hote: Hote): string[] => Object.values(PHRASES_TRACE).map((t) => (typeof t === "string" ? t : t(hote)));
// Les phrases dites pendant le tracé : toutes ont leur enregistrement (tests/voix.test.ts).
export const PHRASES_TRACE = {
  loinFort: "Essaie de passer sur les petits points.",
  loin: "Regarde bien le modèle, et essaie encore.",
  remontre: "Je te remontre. Regarde bien où passe le crayon.",
  continue: "Continue, il manque encore un trait.",
  envers: (hote: Hote) => `C'est bien ! Regarde où ${hote} commence ce trait.`,
  enversCursive: (hote: Hote) => `En lettres attachées, on part du point vert. Regarde ${hote}, puis recommence.`,
  rondCursive: (hote: Hote) => `Ton rond tourne dans l'autre sens. Regarde ${hote}, puis recommence.`,
  ordreCursive: (hote: Hote) => `Le point, la barre et l'accent se font à la fin. Regarde ${hote}, puis recommence.`,
  gribouillis: "Essaie de suivre les petits points, sans gribouiller.",
  gribouillisLeger: "Essaie de suivre le modèle, sans gribouiller.",
  enTrop: "Ton trait va un peu trop loin. Regarde bien le modèle, et recommence.",
  aide1: "Commence au point vert, puis suis les petits points.",
  aide1Leger: "Commence au point vert, et pense au modèle.",
  aide2: (hote: Hote) => `Regarde ${hote} tracer le trait suivant.`, // sans « il » ni « elle » : Mona est « elle », Basile « il »
  aide3: "Regarde bien, puis fais pareil.",
  aide4: (hote: Hote) => `Suis le crayon de ${hote} avec ton doigt.`,
} as const;

export interface OptionsTrace {
  hote: Hote;
  guide: Guide;
  /** tolérance (par défaut : celle du caractère, sinon 9) */
  tol?: number;
  /** démonstration au début : le crayon trace le caractère, puis l'enfant */
  demo?: boolean;
  /** étiquette lue par VoiceOver pour la planche */
  label?: string;
  /** le caractère est réussi : par défaut, la réponse juste à l'hôte */
  reussite?: () => void;
}
export interface SeanceTrace {
  planche: PlancheTrace;
  glyphe: Glyphe;
  hote: Hote;
  guide: Guide;
  /** montre un autre caractère sur la même planche (le prénom, lettre après lettre) */
  suivant(g: Glyphe, o?: Partial<OptionsTrace>): void;
  /** les aides de Plume (1 à 4) : ce qu'elle dit */
  aide(etape: number): string;
  fini: boolean;
}

// La séance de tracé en cours dans une scène : les aides de Plume la retrouvent.
const SEANCES = new WeakMap<HTMLElement, SeanceTrace>();
export const seanceDe = (stage: HTMLElement) => SEANCES.get(stage) ?? null;

/** Une zone qui prend la place disponible dans la scène ; la planche y reste carrée (ou à la forme d'un mot). */
export function zoneTrace(): HTMLElement {
  return h("div", { class: "tr-zone" });
}

export function tracer(view: View, zone: HTMLElement, g: Glyphe, o: OptionsTrace): SeanceTrace {
  const planche = new PlancheTrace({ label: o.label ?? "Le modèle à tracer avec le doigt" });
  planche.tracerPendantDemo = true;
  planche.tolMinPx = TOL_MIN_PX;
  zone.appendChild(planche.el);
  let loinDeSuite = 0, relance: ReturnType<typeof setTimeout> | null = null, relanceDite = false;
  // les traits faits à l'envers déjà remontrés par le crayon (capitales et chiffres)
  const remontres = new Set<number>();
  let opts = o;
  const seance: SeanceTrace = {
    planche, glyphe: g, hote: o.hote, guide: o.guide, fini: false,
    suivant(g2, o2 = {}) { opts = { ...opts, ...o2 }; montrer(g2); },
    aide(etape) {
      const reste = seance.glyphe.prims.map((_, i) => i).filter((i) => !planche.faits[i]);
      if (etape <= 1) {
        // le point vert grossit (en 300 ms) et le reste jusqu'au caractère suivant ; rien ne clignote
        planche.el.classList.add("tr-allume");
        return seance.guide === "fort" ? PHRASES_TRACE.aide1 : PHRASES_TRACE.aide1Leger;
      }
      if (seance.guide !== "fort") { seance.guide = "fort"; planche.changerGuide("fort"); }
      if (etape === 2) { void planche.demo(reste.slice(0, 1)); return PHRASES_TRACE.aide2(seance.hote); }
      void planche.demo(reste);
      return etape === 3 ? PHRASES_TRACE.aide3 : PHRASES_TRACE.aide4(seance.hote);
    },
  };
  const arreterRelance = () => { if (relance) clearTimeout(relance); relance = null; };
  function montrer(g2: Glyphe) {
    arreterRelance();
    seance.glyphe = g2; seance.guide = opts.guide; seance.fini = false; loinDeSuite = 0; relanceDite = false;
    remontres.clear();
    planche.el.classList.remove("tr-allume");
    planche.tol = opts.tol ?? g2.tol ?? 9;
    planche.montrer(g2, opts.guide);
    planche.actif = true;
    if (opts.demo) void planche.demo();
  }
  // un essai raté : la planche s'efface, l'hôte le compte (au 2e et au 3e essai, l'aide de Plume montre déjà le geste),
  // sinon le crayon remontre
  const essaiRate = (texte: string, remontrer: boolean) => {
    planche.effacer();
    planche.actif = true;
    const aides = view.hintStep();
    view.answer(false, null, texte);
    if (remontrer && view.hintStep() === aides && planche.el.isConnected) void planche.demo();
  };
  planche.onDebut = () => arreterRelance();
  planche.onTrait = (ev: EvenementTrait) => {
    if (seance.fini) return;
    if (ev.loin) {
      loinDeSuite++;
      if (loinDeSuite >= 3) { loinDeSuite = 0; essaiRate(PHRASES_TRACE.remontre, true); }
      else { sfx.soft(); void view.say(seance.guide === "fort" ? PHRASES_TRACE.loinFort : PHRASES_TRACE.loin); }
      return;
    }
    loinDeSuite = 0;
    const g2 = seance.glyphe, n = ev.note!;
    if (ev.nouveaux.length) sfx.hop();
    if (!ev.fini) {
      // capitale ou chiffre : un trait fait à l'envers passe ; le crayon montre où il commence, sans erreur
      const envers = !g2.cursive && ev.nouveaux.find((i) => n.sens[i] < -0.4);
      if (envers !== undefined && envers !== false) {
        remontres.add(envers);
        void view.say(PHRASES_TRACE.envers(seance.hote));
        void planche.demo([envers]);
      }
      if (!relanceDite && ev.nouveaux.length) {
        arreterRelance();
        relance = setTimeout(() => {
          relance = null;
          if (!planche.el.isConnected || seance.fini || planche.enDemo) return;
          relanceDite = true;
          void view.say(PHRASES_TRACE.continue);
        }, 5000);
      }
      return;
    }
    arreterRelance();
    const encre = planche.encre.map((t) => t.pts), tol = planche.tolEff;
    if (g2.cursive ? reussiCursive(n, g2, encre, tol) : reussi(n)) {
      seance.fini = true;
      planche.desactiver();
      const reussite = opts.reussite ?? (() => view.answer(true, planche.el));
      // capitale ou chiffre : le dernier trait (ou le seul) fait à l'envers est remontré avant la réussite, sans erreur
      const aMontrer = g2.cursive ? [] : n.sens.map((x, i) => (x < -0.4 && !remontres.has(i) ? i : -1)).filter((i) => i >= 0);
      if (!aMontrer.length) { reussite(); return; }
      aMontrer.forEach((i) => remontres.add(i));
      void Promise.race([Promise.all([view.say(PHRASES_TRACE.envers(seance.hote)), planche.demo(aMontrer)]), sleep(5000)])
        .then(() => { if (planche.el.isConnected) reussite(); });
      return;
    }
    const r = g2.cursive ? raisonCursive(n, g2, encre, tol) : raison(n);
    if (r === "envers") essaiRate(PHRASES_TRACE.enversCursive(seance.hote), true);
    else if (r === "rond") essaiRate(PHRASES_TRACE.rondCursive(seance.hote), true);
    else if (r === "ordre") essaiRate(PHRASES_TRACE.ordreCursive(seance.hote), true);
    else if (r === "en-trop") essaiRate(PHRASES_TRACE.enTrop, false);
    else if (r === "a-cote") essaiRate(PHRASES_TRACE.loin, false);
    else essaiRate(seance.guide === "fort" ? PHRASES_TRACE.gribouillis : PHRASES_TRACE.gribouillisLeger, false);
  };
  SEANCES.set(view.stage, seance);
  // l'exercice s'en va (le suivant, ou la carte) : la planche se défait
  quitterAuDepart(view, planche, () => { arreterRelance(); if (SEANCES.get(view.stage) === seance) SEANCES.delete(view.stage); });
  montrer(g);
  return seance;
}

/** Quand la planche quitte la scène (l'exercice suivant, la carte), elle se défait (son doigt, son observateur). */
export function quitterAuDepart(view: View, planche: PlancheTrace, ensuite?: () => void) {
  if (typeof MutationObserver === "undefined") return;
  const mo = new MutationObserver(() => {
    if (planche.el.isConnected) return;
    mo.disconnect(); planche.detruire(); ensuite?.();
  });
  mo.observe(view.stage, { childList: true, subtree: true });
}

/** Le modèle d'un caractère, dessiné à l'encre (la lettre à retrouver, une gommette) : du SVG, dans le repère 0 à 100. */
export function svgModele(g: Glyphe, o: { trait?: number; couleur?: string; cadre?: string } = {}): string {
  const t = o.trait ?? 8, c = o.couleur ?? "#273043";
  const corps = g.prims.map((p) => (p.t === "dot"
    ? `<circle cx="${p.x}" cy="${p.y}" r="${(t * 0.6).toFixed(1)}" fill="${c}"/>`
    : `<path d="${primDe(p)}" fill="none" stroke="${c}" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round"/>`)).join("");
  return `<svg viewBox="${o.cadre ?? "4 4 92 92"}" aria-hidden="true" style="display:block;width:100%;height:100%">${corps}</svg>`;
}

/** Les notes d'un tracé, pour les tests et la page d'essai. */
export const noterSeance = (s: SeanceTrace) => noter(s.glyphe, s.planche.encre.map((t) => t.pts), s.planche.tolEff, s.planche.need);

export const TRACE_CSS = `
.tr-zone{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(10px,calc(var(--u) * 20));container-type:size}
.tr-zone .planche{width:min(100cqw,100cqh);max-width:100%;max-height:100%}
.tr-zone.tr-mot .planche{width:min(100cqw, calc(100cqh * var(--forme, 2)));height:auto}
.tr-zone.tr-deux .planche{width:min(48cqw,100cqh)}
.planche .pl-depart{transform-box:fill-box;transform-origin:center;transition:transform .3s ease-out}
.planche.tr-allume .pl-depart{transform:scale(1.5)}
@media (prefers-reduced-motion:reduce){.planche .pl-depart{transition:none}}
`;
