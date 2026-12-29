// Le parcours d'un enfant (livraison 6, lot 2 ; décision D32). « Premiers pas » : pour un enfant plus jeune (3-4 ans),
// moins d'activités, sans rien à lire, deux choix au début puis trois au plus, et sa propre durée de séance. Le parent le
// choisit (il est proposé avant 4 ans) et peut en changer à tout moment : rien n'est effacé. Module pur, sans DOM.
import type { ActivityId, SkillState } from "./core";

export type Parcours = "explorateur" | "premiers";
interface Enfant { parcours?: Parcours; skills?: Record<string, SkillState>; minutes?: number; ageMonths?: number }

/** Les activités de « Premiers pas », et le niveau où chacune s'arrête : au-dessus, il faut lire ou compter plus loin. */
export const PREMIERS_PAS: Partial<Record<ActivityId, number>> = {
  sons: 3,      // les sons des lettres, jusqu'au premier son d'un mot
  chants: 2,    // les morceaux d'un mot, les rimes
  chiffres: 2,  // les chiffres de 1 à 6
  marche: 1,    // voir d'un coup d'œil de 1 à 4
  formes: 1,    // les formes plates
  theatre: 1,   // les émotions
  corps: 3,     // les grandes parties du corps, le visage, la main et le pied
  espace: 1,    // le ciel du jour et de la nuit
  calendrier: 3, // les moments de la journée, la journée dans l'ordre, l'hiver et l'été
  miroir: 2,    // trouver l'autre moitié, la dessiner sur des petits points
  orchestre: 2, // les instruments les plus connus, leurs sons, et comment on en joue
  defis: 1,     // le plus et autant, puis le moins : les paniers jusqu'à 6
  cassetetes: 1, // ranger trois choses, ce qui va ensemble, deux familles
  metiers: 1,   // qui fait quoi : les douze métiers les plus connus
};
/** Les compétences que ces niveaux travaillent (l'espace parent ne montre qu'elles ; vérifié par tests/premiers_pas.test.ts). */
export const COMPETENCES_PREMIERS_PAS = [
  "LECT.SON.MONTRER", "LECT.SON.DIRE", "LECT.SON.TRACER", "LECT.PHONO.PHONEME", "LECT.PHONO.SYLLABES", "LECT.PHONO.RIME",
  "NUM.CHIFFRE.TRACER", "NUM.CHIFFRE.QUANTITE", "NUM.VOIR.4", "NUM.COMPARER", "DECOUV.METIERS.QUI", "GEO.FORMES2D.NOM", "COEUR.EMOTIONS",
  "CORPS.PARTIES", "CORPS.VISAGE", "CORPS.MAIN", "CIEL.JOUR", "TEMPS.MOMENTS", "TEMPS.JOURNEE", "TEMPS.SAISONS",
  "ENIG.RANGER", "ENIG.FAMILLES", "ART.MIROIR.TROUVER", "ART.MIROIR.DESSINER", "ART.MUSIQUE.NOMMER", "ART.MUSIQUE.GESTE", "ART.MUSIQUE.ECOUTER",
];
/** Moins d'exercices par partie là où le premier niveau n'a que quatre questions différentes : pas deux fois la même. */
const EXERCICES_PREMIERS_PAS: Partial<Record<ActivityId, number>> = { marche: 4, formes: 4, theatre: 4 };
export const exercicesPartie = (mod: { id: ActivityId; items: number }, p: Enfant) => (premiersPas(p) ? EXERCICES_PREMIERS_PAS[mod.id] ?? mod.items : mod.items);
/** Dessine pas à pas : les dessins du premier niveau, et le miroir libre ; le coin calme reste ouvert. */
export const DESSIN_PREMIERS_PAS = 1;
export const MINUTES_PREMIERS_PAS = 8;
/** Avant cet âge (en mois), « Premiers pas » est proposé à la création ; le parent décide. */
export const AGE_PREMIERS_PAS = 48;

export const premiersPas = (p: Enfant) => p.parcours === "premiers";
export const parcoursPropose = (ageMonths: number): Parcours => (ageMonths < AGE_PREMIERS_PAS ? "premiers" : "explorateur");
export const activiteOuverte = (id: ActivityId, p: Enfant) => !premiersPas(p) || PREMIERS_PAS[id] !== undefined;
export const niveauMax = (mod: { id: ActivityId; maxLevel: number }, p: Enfant) =>
  (premiersPas(p) ? Math.min(mod.maxLevel, PREMIERS_PAS[mod.id] ?? mod.maxLevel) : mod.maxLevel);
/** Combien de réponses proposer : dans « Premiers pas », deux pour commencer (six réponses), puis trois au plus. */
export const nombreDeChoix = (p: Enfant, competence: string, n: number) =>
  (premiersPas(p) ? Math.min(n, (p.skills?.[competence]?.n ?? 0) < 6 ? 2 : 3) : n);
/** La durée de séance d'un enfant : la sienne si le parent l'a réglée, sinon celle de l'appli. */
export const minutesDeSeance = (p: Enfant | null, reglage: number) => p?.minutes ?? reglage;
