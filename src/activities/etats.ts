// Ce que partagent les activités du temps (livraison 6, lot 4 : l'horloge, le calendrier). L'état d'un exercice, le temps
// qu'il est à l'écran : ses cartes, sa question du moment, et l'erreur que l'enfant vient de faire ; et les gestes
// d'aide de Plume sur des cartes (en écarter une, éclairer la bonne).
import type { View } from "../host";
import { glow } from "../ui";
import { apresErreur } from "./corps_scene";

export interface Etat {
  cartes?: () => HTMLElement[];
  /** la question de l'étape en cours, quand l'enfant la redemande */
  question?: () => string;
  /** ce que l'enfant vient de toucher, quand il se trompe : l'aide commence par lui */
  rate?: string;
}
export function etats<E extends Etat>() {
  const tous = new WeakMap<HTMLElement, E>();
  return {
    de: (view: View) => tous.get(view.stage),
    poser(view: View, etat: E, ...els: (Node | null)[]) { tous.set(view.stage, etat); view.stage.append(...els.filter((x): x is Node => !!x)); },
    /** Une réponse qui n'est pas la bonne : « encore » la nomme et relance. À partir de la deuxième, l'hôte donne une aide à
     *  la place ; elle commence alors par « rate » : l'enfant entend toujours ce qu'il vient de toucher. */
    rater(view: View, el: Element | null, encore: string, rate = encore) {
      const etat = tous.get(view.stage)!;
      etat.rate = rate;
      view.answer(false, el, encore);
      etat.rate = undefined;
    },
    /** L'aide, précédée de l'erreur qui l'a fait venir. */
    aide(view: View, texte: string) { const e = tous.get(view.stage); return e?.rate ? apresErreur(e.rate, texte) : texte; },
  };
}
const ecartee = (c: HTMLElement) => c.style.pointerEvents === "none";
/** Une carte de moins : la première fausse encore là, s'il en reste une autre. */
export function ecarter(cartes: readonly HTMLElement[], bon: string): boolean {
  const faux = cartes.filter((c) => c.dataset.t !== bon && !ecartee(c));
  if (faux.length < 2) return false;
  faux[0].style.opacity = "0.25"; faux[0].style.pointerEvents = "none";
  return true;
}
/** Un exercice en plusieurs étapes : à la suivante, les cartes écartées reviennent, et plus rien ne brille. */
export function ramener(cartes: readonly HTMLElement[]) { for (const c of cartes) { glow(c, false); if (ecartee(c)) { c.style.opacity = ""; c.style.pointerEvents = ""; } } }
export function eclairer(cartes: readonly HTMLElement[], bon: string) { const c = cartes.find((x) => x.dataset.t === bon); if (c) glow(c); }
