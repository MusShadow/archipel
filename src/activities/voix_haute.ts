// Répondre tout haut (livraison 6 : les sons de Mona, « Mon corps ») : l'enfant dit d'abord la réponse, puis choisit
// parmi des réponses qui parlent (des coquillages, des bulles) celle qui dit la même chose. L'appli n'écoute pas
// l'enfant. La question laisse un temps de silence (Item.pause) avant que Plume lise les réponses ; en mode accompagné,
// l'adulte qui a entendu la bonne réponse maintient « Dit tout seul », et l'exercice compte sans choix.
import { app } from "../app";
import { imgHTML } from "../design/dessins";
import type { Item, View } from "../host";
import { longPress } from "../screens/common";
import { h, icon } from "../ui";

/** Le temps de répondre tout haut, avant que les réponses parlent (ms). */
export const TEMPS_DE_DIRE = 2600;
const APPUI_ADULTE = 1200; // comme le cadenas de l'espace parent : un doigt d'enfant qui traîne ne valide rien

export interface ReponseDite {
  id: string;
  /** ce que la réponse dit (data-say : lu par l'hôte, réentendu avec le bouton) */
  dit: string;
  /** son image de l'atelier et son nom (« le coquillage doré », « la bulle rose ») */
  image: string; nom: string;
}
/** Les réponses qui parlent, chacune avec son grand bouton d'écoute (réécouter est la moitié du jeu). */
export function reponsesDites(reponses: readonly ReponseDite[], choisir: (r: ReponseDite, b: HTMLElement) => void): HTMLElement {
  return h("div", { class: "vh-rang" }, ...reponses.map((r) => {
    const b = h("button", { type: "button", class: "card vh-reponse", "data-t": r.id, "data-say": r.dit, "aria-label": r.nom.charAt(0).toUpperCase() + r.nom.slice(1), html: imgHTML(r.image) });
    b.addEventListener("click", () => choisir(r, b));
    return h("div", { class: "vh-col" }, b, h("button", { type: "button", class: "vh-ecouter", "data-ecouter": "", "aria-label": `Écouter ${r.nom}`, html: icon("sound", "#12737B", 2.4) }));
  }));
}
/** « Dit tout seul » : pour l'adulte, en mode accompagné seulement. L'exercice compte alors sans hasard. */
export function ditToutSeul(item: Item, view: View, modele: Element, quoi: string): HTMLElement | null {
  if (!app.data?.settings.accompanied) return null;
  const b = h("button", { type: "button", class: "vh-adulte", "data-adulte": "", "aria-label": `Pour l'adulte : l'enfant a dit ${quoi} tout seul (maintenir appuyé)` }, h("span", { class: "vh-jauge", "aria-hidden": "true" }), h("span", {}, "Dit tout seul"));
  longPress(b, APPUI_ADULTE, () => { item.guess = 0; item.form = "recit"; view.answer(true, modele); });
  return b;
}

export const VOIX_HAUTE_CSS = `
.vh-rang{display:flex;justify-content:center;gap:max(12px,calc(var(--u) * 20))}
.vh-col{display:flex;flex-direction:column;align-items:center;gap:max(8px,calc(var(--u) * 12))}
.vh-reponse{width:max(120px,calc(var(--u) * 200));aspect-ratio:1;display:flex;align-items:center;justify-content:center}
.vh-reponse img{width:80%;height:80%;object-fit:contain}
.vh-ecouter{width:max(78px,calc(var(--u) * 84));aspect-ratio:1;border-radius:50%;background:#fff;border:2.5px solid #A9DFE3;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:var(--ombre-douce)}
.vh-ecouter svg{width:52%!important;height:52%!important}
.vh-adulte{position:relative;flex:none;min-height:48px;padding:6px 14px;border-radius:14px;border:2px solid var(--bord,#D9CBB0);background:rgba(255,253,248,.92);font:600 15px/1.2 Inter,system-ui,sans-serif;color:#4A5468;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
.vh-adulte span{position:relative}
.vh-adulte .vh-jauge{position:absolute;inset:0;background:#CFEBDD;transform-origin:left;transform:scaleX(var(--p,0))}
@media (orientation:portrait){.vh-reponse{width:max(150px,calc(var(--u) * 260))}}
`;
