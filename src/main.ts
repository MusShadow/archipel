// Point d'entrée : styles, voix, sons, puis premier écran.
import { app } from "./app";
import { nav } from "./nav";
import { registerChildScreens } from "./screens/child";
import { registerParentScreens } from "./screens/parent";
import { SCREENS_CSS } from "./screens/styles";
import { appliquerReglages, audioPlayback, natural, sfx, speech, voice } from "./services";
import { CSS } from "./ui";
import { FETE_CSS } from "./fete";
import { CSS_COMPOSANTS } from "./design/composants";
import { cssVariables } from "./design/jetons";
import { estVitrine, pageVitrine } from "./vitrine";
import { ESSAI_TRACE_CSS, estEssaiTrace, pageEssaiTrace } from "./screens/essai_trace";
import { PLANCHE_CSS } from "./screens/planche";
import { TRACE_CSS } from "./activities/trace_commun";
import { CHIFFRES_CSS } from "./activities/chiffres";
import { ECRIRE_CSS } from "./activities/ecrire";
import { SONS_CSS } from "./activities/sons";
import { VOIX_HAUTE_CSS } from "./activities/voix_haute";
import { CORPS_CSS } from "./activities/corps";
import { CALENDRIER_CSS } from "./activities/calendrier";
import { CASSETETES_CSS } from "./activities/cassetetes";
import { DEFIS_CSS } from "./activities/defis";
import { METIERS_CSS } from "./activities/metiers";
import { ESPACE_CSS } from "./activities/espace";
import { HORLOGE_CSS } from "./activities/horloge";
import { MIROIR_CSS } from "./activities/miroir";
import { ORCHESTRE_CSS } from "./activities/orchestre";
import { ILE_CSS } from "./screens/ile";
import { VIVANT_CSS } from "./screens/vivant";
import { CADRE_CSS, PEAU_ACTIVITE_CSS } from "./host";
import { STYLES_L2 } from "./screens/styles2";
import { DESSINS_CSS } from "./design/dessins";
import { MARIONNETTE_CSS } from "./design/marionnette";
import { VOLCAN_VIVANT_CSS } from "./activities/volcan_scene";
import { GOUTTE_SCENE_CSS } from "./activities/goutte_scene";
import { SCENES_CSS } from "./activities/scenes_communes";
import { DECHETS_SCENE_CSS } from "./activities/dechets_scene";
import { THEATRE_SCENE_CSS } from "./activities/theatre_scene";
import { STYLES_L3 } from "./screens/styles3";
import { STYLES_L4 } from "./screens/styles4";

const style = document.createElement("style");
// Système de design d'Archipel 2 (variables et composants album), puis les styles des écrans.
style.textContent = cssVariables() + CSS_COMPOSANTS + CSS + PEAU_ACTIVITE_CSS + SCREENS_CSS + FETE_CSS + ILE_CSS + VIVANT_CSS + CADRE_CSS + STYLES_L2 + DESSINS_CSS + STYLES_L3 + STYLES_L4 + MARIONNETTE_CSS + VOLCAN_VIVANT_CSS + SCENES_CSS + GOUTTE_SCENE_CSS + DECHETS_SCENE_CSS + THEATRE_SCENE_CSS + PLANCHE_CSS + ESSAI_TRACE_CSS + TRACE_CSS + CHIFFRES_CSS + ECRIRE_CSS + VOIX_HAUTE_CSS + SONS_CSS + CORPS_CSS + ESPACE_CSS + HORLOGE_CSS + MIROIR_CSS + ORCHESTRE_CSS + CASSETETES_CSS + DEFIS_CSS + METIERS_CSS + CALENDRIER_CSS;
document.head.appendChild(style);

app.root = document.getElementById("app")!;
// Voix naturelle de Plume : pack de phrases enregistrées (la voix de l'appareil reste en secours).
appliquerReglages(app.data.settings);
speech.childName = () => app.profile?.name ?? null;
// Livraison 5 : demander que les progrès de l'enfant ne soient jamais effacés par le navigateur pour faire de la place.
try { void navigator.storage?.persist?.().catch(() => undefined); } catch { /* rien */ }
// Pour les tests de bout en bout et le diagnostic : état de la voix, phrases dites par la voix de l'appareil.
(globalThis as any).__archipelVoix = { natural, speech };
voice.enfant = () => app.profile?.id ?? null; // les enregistrements du studio faits pour l'enfant qui joue passent avant

// Le son ne peut démarrer qu'après un contact de l'enfant (règle des navigateurs). Safari (iPad) n'accepte que la fin
// d'un appui ou un clic, coupe le son des pages en mode silencieux et peut l'interrompre : session « playback »,
// relance à chaque contact et au retour dans l'appli.
audioPlayback();
window.addEventListener("pointerdown", () => sfx.unlock(false), { passive: true, capture: true });
for (const ev of ["pointerup", "touchend", "click", "keydown"]) window.addEventListener(ev, () => { sfx.unlock(true); speech.amorcer(); }, { passive: true, capture: true });
document.addEventListener("visibilitychange", () => { if (!document.hidden) sfx.unlock(false); });
// Appli en arrière-plan : le temps de séance s'arrête.
document.addEventListener("visibilitychange", () => (document.hidden ? app.pause("cache") : app.resume("cache")));
// Pas de zoom accidentel au double appui ni de menu contextuel sur les images.
document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
document.addEventListener("contextmenu", (e) => { if (!(e.target as HTMLElement).closest(".parent")) e.preventDefault(); });

// Appli ouverte depuis son adresse (et non intégrée dans une autre page) : copie gardée pour le hors-ligne.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && window.top === window) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => { /* hors-ligne indisponible */ }); });
}

registerChildScreens();
registerParentScreens();
// Vitrine du système de design (adresse …#vitrine) : page cachée, pour juger les fondations sur l'iPad.
// Essai du tracé (adresse …#essai-trace, livraison 6) : page cachée, à faire sur l'iPad avec l'enfant.
if (estVitrine()) app.show(pageVitrine());
else if (estEssaiTrace()) app.show(pageEssaiTrace());
else if (app.data.profiles.length) nav.start(); else nav.setup();
let resterSurEssai = false;
window.addEventListener("hashchange", () => {
  if (estEssaiTrace() && resterSurEssai) { resterSurEssai = false; return; } // l'adulte a choisi de rester
  const essai = document.querySelector(".et-page") as (HTMLElement & { essaisNonCopies?: () => boolean }) | null;
  if (!estEssaiTrace() && essai?.essaisNonCopies?.() && !confirm("Des essais du tracé ne sont pas copiés : ils seront perdus. Quitter quand même ?")) {
    resterSurEssai = true;
    location.hash = "#essai-trace";
    return;
  }
  if (estVitrine()) app.show(pageVitrine());
  else if (estEssaiTrace()) app.show(pageEssaiTrace());
  else if (document.querySelector(".v-page, .et-page")) location.reload(); // retour arrière : on quitte la page cachée
});
