// Registre des activités et de leurs îles.
import type { ActivityId, DomainId } from "../core";
import { drawingStickerSVG } from "../drawings";
import type { ActivityModule } from "../host";
import { portraitSVG } from "../ui";
import { atelierdrapeaux } from "./atelierdrapeaux";
import { bip, bipStickerSVG } from "./bip";
import { calendrier, calendrierStickerSVG } from "./calendrier";
import { cassetetes, casseteteStickerSVG } from "./cassetetes";
import { chants, emojiStickerSVG } from "./chants";
import { chiffres, chiffreStickerSVG } from "./chiffres";
import { corps, corpsStickerSVG } from "./corps";
import { dechets } from "./dechets";
import { dechetsStickerSVG } from "./dechets_art";
import { defis, defiStickerSVG } from "./defis";
import { drapeau, flagStickerSVG } from "./drapeau";
import { ecrire, lettreStickerSVG } from "./ecrire";
import { espace, espaceStickerSVG } from "./espace";
import { horloge, horlogeStickerSVG } from "./horloge";
import { metiers, metierStickerSVG } from "./metiers";
import { miroir, miroirStickerSVG } from "./miroir";
import { orchestre, orchestreStickerSVG } from "./orchestre";
import { sons, sonStickerSVG } from "./sons";
import { flotte } from "./flotte";
import { formes } from "./formes";
import { goutte } from "./goutte";
import { goutteStickerSVG } from "./goutte_art";
import { lis } from "./lis";
import { appleStickerSVG, marche } from "./marche";
import { motifs } from "./motifs";
import { frogStickerSVG, nenuphars } from "./nenuphars";
import { cookieStickerSVG, partage } from "./partage";
import { syllabes, syllableStickerSVG } from "./syllabes";
import { theatre } from "./theatre";
import { tri } from "./tri";
import { triStickerSVG } from "./tri_art";
import { volcan } from "./volcan";
import { volcanStickerSVG } from "./volcan_art";

export const ACTIVITIES: ActivityModule<any>[] = [marche, nenuphars, partage, chiffres, defis, sons, syllabes, chants, lis, drapeau, atelierdrapeaux, formes, bip, motifs, cassetetes, flotte, goutte, volcan, tri, dechets, metiers, theatre, corps, espace, calendrier, horloge, ecrire, miroir, orchestre];
export const ACTIVITY_BY_ID: Record<string, ActivityModule<any>> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));
export const ACTIVITIES_BY_ISLAND: Record<string, ActivityModule<any>[]> = {};
for (const a of ACTIVITIES) (ACTIVITIES_BY_ISLAND[a.island] ??= []).push(a);

// Toutes les activités suivies (modules d'exercices + écrans à part : dessin pas à pas, histoires).
export interface ActivityMeta { id: ActivityId; title: string; domain: DomainId; island: string; maxLevel: number; skills: string[] }
export const META: ActivityMeta[] = [
  ...ACTIVITIES.map((a) => ({ id: a.id, title: a.title, domain: a.domain, island: a.island, maxLevel: a.maxLevel, skills: a.skills })),
  { id: "dessin", title: "Dessine pas à pas", domain: "atelier", island: "atelier", maxLevel: 3, skills: ["ART.TRACE", "ART.ETAPES"] },
  { id: "histoires", title: "Mes histoires", domain: "lecture", island: "mots", maxLevel: 1, skills: ["LECT.TEXTE.COMPRENDRE"] },
];
export const META_BY_ID: Record<string, ActivityMeta> = Object.fromEntries(META.map((m) => [m.id, m]));

/** Une île sans activité pour cet enfant (« Premiers pas ») : le Port est « il », les îles sont « elles ». */
export const dortEncore = (id: string) => { const nom = ISLAND_SPOKEN[id]; return `${nom.charAt(0).toUpperCase()}${nom.slice(1)} dort encore. ${id === "port" ? "Il" : "Elle"} se réveillera bientôt !`; };
export const ISLAND_SPOKEN: Record<string, string> = {
  nombres: "l'île des Nombres", mots: "l'île des Mots", port: "le Port des Voyages", enigmes: "l'île des Énigmes",
  decouvertes: "l'île des Découvertes", atelier: "l'île de l'Atelier", coeur: "l'île du Cœur", ciel: "l'île du Ciel",
};

// Les gommettes sont stockées sans dessin (type + référence) et redessinées à l'affichage.
export function stickerArt(kind: string, ref?: string): string {
  if (kind === "drapeau" && ref) return flagStickerSVG(ref);
  if (kind === "syllabe") return syllableStickerSVG(ref ?? "ma");
  if (kind === "chant" || kind === "livre") return emojiStickerSVG(ref ?? "🎵", "#FFE0D3");
  if (kind === "grenouille") return frogStickerSVG();
  if (kind === "biscuit") return cookieStickerSVG();
  if (kind === "depart") return departStickerSVG();
  if (kind === "forme" || kind === "motif") return emojiStickerSVG(ref ?? "🔷", "#E6DEFA");
  if (kind === "bip") return bipStickerSVG();
  if (kind === "cassetete") return casseteteStickerSVG(ref);
  if (kind === "defi") return defiStickerSVG(ref);
  if (kind === "metier") return metierStickerSVG(ref);
  if (kind === "theatre") return emojiStickerSVG(ref ?? "🎭", "#FBD9E7");
  if (kind === "flotte") return emojiStickerSVG(ref ?? "🦆", "#D5F0E1");
  if (kind === "goutte") return goutteStickerSVG(ref);
  if (kind === "volcan") return volcanStickerSVG(ref);
  if (kind === "tri") return triStickerSVG(ref);
  if (kind === "dechets") return dechetsStickerSVG(ref);
  if (kind === "dessin") return drawingStickerSVG(ref);
  if (kind === "lettre") return lettreStickerSVG(ref);
  if (kind === "son") return sonStickerSVG(ref);
  if (kind === "chiffre") return chiffreStickerSVG(ref);
  if (kind === "corps") return corpsStickerSVG(ref);
  if (kind === "espace") return espaceStickerSVG(ref);
  if (kind === "horloge") return horlogeStickerSVG(ref);
  if (kind === "calendrier") return calendrierStickerSVG(ref);
  if (kind === "miroir") return miroirStickerSVG(ref);
  if (kind === "orchestre") return orchestreStickerSVG(ref);
  return appleStickerSVG();
}
export const departStickerSVG = () => `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><g transform="translate(9 9) scale(0.62)">${portraitSVG("plume")}</g></svg>`;
