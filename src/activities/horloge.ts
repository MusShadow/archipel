// Île du Ciel — « L'horloge de Nova » (livraison 6, lot 4 ; décision D28). Six niveaux :
//   1 la petite aiguille toute seule ; 2 les deux aiguilles, l'heure pile ; 3 la même heure en chiffres, et une heure pour
//   chaque moment ; 4 et demie ; 5 et quart, moins le quart ; 6 l'heure comme sur l'iPad (14:35).
// Douze sortes d'exercices :
//   regler : il met les aiguilles à l'heure, puis fait sonner la cloche ; trouver : trois horloges ; lire : il dit l'heure
//   tout haut, puis choisit la bulle qui dit pareil ; aiguille : la petite, ou la grande ; tour : la grande aiguille fait un
//   tour, un demi-tour, un quart de tour ; pareil : des chiffres aux aiguilles, et des aiguilles aux chiffres ; composer : il
//   met le réveil à l'heure ; agenda : un rendez-vous sur l'archipel ; moment : « C'est l'heure de quoi ? » ; chiffres :
//   il lit 14:35 tout haut ; reveil : il cherche 14:35 parmi trois réveils ; soir : 15:00, c'est trois heures de l'après-midi.
// Une erreur dit l'heure que l'enfant a choisie ; au réveil du niveau 6, ce qui reste à changer. Avant la toute première
// question, il fait parler la petite aiguille ; à la fin de la partie, il compte les coups de l'horloge.
import type { Form, Rng } from "../core";
import { calqueSVG, imgHTML } from "../design/dessins";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { emoji } from "../lexique";
import { nombreDeChoix } from "../parcours";
import { AGENDA, APRES_MIDI, CHIFFRES, HEURES_DE, HEURES_NIVEAU, decrite, depuisMinutes, diteAiguilles, diteChiffres, diteMaison, ecrite, leurresAiguilles, leurresChiffres, lue, memeHeure, minutesDe, nombreDit, numero, pasDe } from "../temps";
import { glow, h } from "../ui";
import { Maj } from "./corps_scene";
import type { SceneEspace } from "./espace_scene";
import { ecarter, eclairer, etats, type Etat } from "./etats";
import { COUCOU, DECOUVERTE, HORLOGE_SCENE_CSS, TOURS, coucou, decouverte, deuxAiguilles, direHeure, horlogeHTML, horlogeMobile, reveilHTML, reveilMobile, tourMobile, type Aiguille, type Reglable, type TourId } from "./horloge_scene";
import { TEMPS_DE_DIRE, ditToutSeul, reponsesDites } from "./voix_haute";

export type Kind = "regler" | "trouver" | "lire" | "aiguille" | "tour" | "pareil" | "composer" | "agenda" | "moment" | "chiffres" | "reveil" | "soir";
export interface HorlogeItem extends Item {
  kind: Kind;
  /** l'heure cherchée (« 03:30 »), ou l'aiguille, le tour, le rendez-vous, le moment */
  cible: string;
  /** les réponses proposées, dans l'ordre où elles sont posées */
  choix?: string[];
  /** l'heure affichée au départ */
  depart?: string;
  /** pareil : vers les aiguilles, ou vers les chiffres */
  vers?: "aiguilles" | "chiffres";
  /** la petite aiguille toute seule */
  seule?: boolean;
}

// ---------- Ce que dit Nova ----------
const le = (n: number) => `le ${nombreDit(n)}`;
const suivante = (n: number) => (n % 12) + 1;
export const PHRASES_HORLOGE = {
  trouver: (t: string) => `Touche l'horloge qui montre ${diteAiguilles(t)}.`,
  regler: (t: string) => `Mets l'horloge à ${diteAiguilles(t)}.`,
  cloche: "Quand c'est prêt, fais sonner la cloche.",
  pret: "C'est prêt ! Fais sonner la cloche.",
  lire: "Quelle heure est-il ? Dis l'heure tout haut. Puis cherche la bulle qui dit pareil.",
  bulle: direHeure,
  ilEst: (t: string) => `Il est ${diteAiguilles(t)}.`,
  ca: (t: string) => `Ça, c'est ${diteAiguilles(t)}.`,
  cherche: (t: string) => `Cherche ${diteAiguilles(t)}.`,
  /** au niveau 2, une horloge où c'est la grande aiguille qui est sur le bon numéro */
  grandeSur: (n: number) => `Ici, c'est la grande aiguille qui est sur ${le(n)}. L'heure, c'est la petite aiguille qui la montre.`,
  // où sont les aiguilles d'une horloge à l'heure : le rappel après une bonne réponse, et l'aide quand l'enfant la lit
  petite: (t: string) => `La petite aiguille est ${ou(t)}.`,
  grande: { 0: "La grande aiguille est tout en haut, sur le douze.", 15: "La grande aiguille est sur le trois : c'est et quart.", 30: "La grande aiguille est tout en bas, sur le six : c'est et demie.", 45: "La grande aiguille est sur le neuf : c'est moins le quart." } as Record<number, string>,
  // où les mettre, ou les chercher : l'horloge que l'enfant a sous les yeux n'est pas (encore) la bonne
  metsPetite: (t: string) => `Mets la petite aiguille ${ou(t)}.`,
  metsGrande: { 15: "Mets la grande aiguille sur le trois : c'est et quart.", 30: "Mets la grande aiguille tout en bas, sur le six : c'est et demie.", 45: "Mets la grande aiguille sur le neuf : c'est moins le quart." } as Record<number, string>,
  cherchePetite: (t: string) => `Cherche l'horloge où la petite aiguille est ${ou(t)}.`,
  chercheGrande: { 0: "Cherche l'horloge où la grande aiguille est tout en haut, sur le douze.", 15: "Cherche l'horloge où la grande aiguille est sur le trois.", 30: "Cherche l'horloge où la grande aiguille est tout en bas, sur le six.", 45: "Cherche l'horloge où la grande aiguille est sur le neuf." } as Record<number, string>,
  regardePetite: "Regarde la petite aiguille : c'est elle qui montre l'heure.",
  numero: "Le bon numéro s'allume. Mets la petite aiguille dessus.",
  fantome: "Mets les aiguilles sur les aiguilles en pointillé.",
  fantomeSeul: "Mets l'aiguille sur l'aiguille en pointillé.",
  // les deux aiguilles
  aiguille: { petite: "Touche la petite aiguille. C'est elle qui montre l'heure.", grande: "Touche la grande aiguille. C'est elle qui montre les minutes." } as Record<Aiguille, string>,
  aiguilleOui: { petite: "Oui ! La petite aiguille montre l'heure.", grande: "Oui ! La grande aiguille montre les minutes." } as Record<Aiguille, string>,
  aiguilleNon: { petite: "Ça, c'est la grande aiguille : elle est longue.", grande: "Ça, c'est la petite aiguille : elle est courte." } as Record<Aiguille, string>,
  aiguilleOu: { petite: "La petite aiguille est orange, et toute courte.", grande: "La grande aiguille est bleue, et toute longue." } as Record<Aiguille, string>,
  chercheAiguille: { petite: "Cherche la petite.", grande: "Cherche la grande." } as Record<Aiguille, string>,
  // un tour
  tour: {
    entier: "Fais faire un tour entier à la grande aiguille, avec ton doigt. Regarde bien la petite.", demi: "Fais faire un demi-tour à la grande aiguille : du douze jusqu'au six.",
    quart: "Fais faire un quart de tour à la grande aiguille : du douze jusqu'au trois.", moins: "Fais avancer la grande aiguille du douze jusqu'au neuf.",
  } as Record<TourId, string>,
  tourOui: {
    entier: "Oui ! Un tour entier de la grande aiguille, et une heure est passée.", demi: "Oui ! Un demi-tour, c'est une demi-heure.", quart: "Oui ! Un quart de tour, c'est un quart d'heure.", moins: "Oui ! Encore un quart de tour, et ce sera l'heure pile.",
  } as Record<TourId, string>,
  prendre: "Pose ton doigt sur la grande aiguille, et fais-la tourner comme la flèche.",
  jusque: (n: number) => `Continue, jusqu'au ${nombreDit(n)}.`,
  depasse: (n: number) => `Tu as dépassé ${le(n)}. Reviens un peu.`,
  // les chiffres
  pareil: { aiguilles: "Regarde le réveil. Quelle horloge montre la même heure ?", chiffres: "Regarde l'horloge. Quel réveil montre la même heure ?" },
  avant: (t: string) => `Devant les deux points, ce sont les heures.${lue(t).h < 10 ? " Le petit zéro de devant ne se dit pas." : ""}`,
  apres: "Après les deux points, ce sont les minutes.",
  composer: (t: string, aiguilles: boolean) => `Mets le réveil à ${aiguilles ? diteAiguilles(t) : diteChiffres(t)}.`,
  agenda: "Touche le réveil qui montre cette heure.",
  devant: (n: number) => `Cherche ${le(n)}, devant les deux points.`,
  metsDevant: (n: number) => `Avec les flèches, mets ${le(n)} devant les deux points.`,
  moment: (dit: string) => `Il est ${dit}. C'est l'heure de quoi ?`,
  momentNon: { "petit-dejeuner": "Le petit-déjeuner, c'est le matin.", dejeuner: "Le déjeuner, c'est à midi.", gouter: "Le goûter, c'est l'après-midi.", diner: "Le dîner, c'est le soir.", dodo: "Dormir, c'est la nuit.", ecole: "L'école, c'est pendant la journée." } as Record<string, string>,
  momentAide: "Regarde le ciel, à côté de l'horloge : il montre le moment de la journée.",
  chiffres: "Quelle heure est écrite ? Dis-la tout haut. Puis cherche la bulle qui dit pareil.",
  dite: (t: string) => `${Maj(diteChiffres(t))}.`,
  ilEstChiffres: (t: string) => `Il est ${diteChiffres(t)}.`,
  caChiffres: (t: string) => `Ça, c'est ${diteChiffres(t)}.`,
  reveil: (t: string) => `Touche le réveil qui montre ${diteChiffres(t)}.`,
  dabord: (t: string) => `Regarde d'abord les heures : ${nombreDit(lue(t).h, true)}.`,
  puis: (t: string) => (lue(t).m ? `Regarde les minutes : ${nombreDit(lue(t).m)}.` : "Regarde les minutes : deux zéros."),
  soir: (t: string) => `${Maj(diteChiffres(t))}, c'est quelle heure ${lue(t).h < 18 ? "de l'après-midi" : "du soir"} ? Touche la bonne horloge.`,
  soirOui: (t: string) => `Oui ! ${Maj(diteChiffres(t))}, c'est ${diteMaison(t)}.`,
  continue: "Après midi, on continue de compter : treize heures, c'est une heure ; quatorze heures, c'est deux heures.",
  douzeEt: (t: string) => `${Maj(nombreDit(lue(t).h))}, c'est douze, et encore ${nombreDit(lue(t).h - 12)}.`,
  // partout
  encore: "Cherche encore.",
  horlogeBrille: "C'est l'horloge qui brille.", reveilBrille: "C'est le réveil qui brille.", bulleBrille: "C'est la bulle qui brille.", carteBrille: "C'est l'image qui brille.", la: "C'est là que ça brille.",
  fleche: "Touche la flèche qui brille.",
  uneDeMoins: "Il y a une réponse de moins. Regarde bien les deux autres.",
};
/** « sur le trois », « au milieu, entre le trois et le quatre » : la place de la petite aiguille. */
function ou(t: string): string {
  const n = numero(lue(t).h), { m } = lue(t);
  return m === 0 ? `sur ${le(n)}` : m === 15 ? `juste après ${le(n)}` : m === 30 ? `au milieu, entre ${le(n)} et ${le(suivante(n))}` : `juste avant ${le(suivante(n))}`;
}
const ph = PHRASES_HORLOGE;
const COULEURS = ["rose", "jaune", "bleue"];

// ---------- Exercices ----------
const COMPETENCE: Record<number, string> = { 1: "TEMPS.HEURE", 2: "TEMPS.HEURE", 3: "TEMPS.NUMERIQUE", 4: "TEMPS.DEMIE", 5: "TEMPS.QUARTS", 6: "TEMPS.MINUTES" };
const DIFFICULTE: Record<number, number> = { 1: 0.2, 2: 0.5, 3: 0.9, 4: 1.2, 5: 1.6, 6: 1.9 };
const base = (n: number, level: number, form: Form, guess: number, plus = 0) => ({ level, skill: COMPETENCE[n], difficulty: Math.round((DIFFICULTE[n] + plus) * 100) / 100, form, guess });
const premiers = (ctx: Ctx, n: number) => (ctx.profile.skills?.[COMPETENCE[n]]?.n ?? 0) < 6;
/** À quel niveau on demande cette heure pile, cette demie, ce quart. */
const niveauDe = (t: string) => (lue(t).m === 0 ? 2 : lue(t).m === 30 ? 4 : 5);

/** L'heure de départ : à deux ou trois gestes de la bonne, d'un côté ou de l'autre. */
function depart(t: string, r: Rng): string {
  return depuisMinutes(minutesDe(t) + r.pick([-3, -2, 2, 3]) * pasDe(t));
}
function reglerItem(t: string, n: number, level: number, r: Rng, ctx: Ctx): HorlogeItem {
  return { ...base(n, level, "manipulation", 0.05), kind: "regler", cible: t, depart: depart(t, r), seule: n === 1, prompt: `${ph.regler(t)}${premiers(ctx, n) ? ` ${ph.cloche}` : ""}` };
}
/** Au niveau 2, une fois sur deux, une horloge où c'est la grande aiguille qui est sur le bon numéro. */
const inversee = (t: string) => ecrite(12, numero(lue(t).h) * 5);
function trouverItem(t: string, n: number, level: number, r: Rng): HorlogeItem {
  const l = leurresAiguilles(t, r);
  if (n === 2 && t !== "12:00" && r.next() < 0.5) l[1] = inversee(t);
  return { ...base(n, level, "image", 1 / 3), kind: "trouver", cible: t, choix: r.shuffle([t, ...l]), seule: n === 1, prompt: ph.trouver(t) };
}
const lireItem = (t: string, n: number, level: number, r: Rng): HorlogeItem => ({ ...base(n, level, "symbole", 1 / 3, 0.2), kind: "lire", cible: t, choix: r.shuffle([t, ...leurresAiguilles(t, r)]), seule: n === 1, pause: TEMPS_DE_DIRE, prompt: ph.lire });
const aiguilleItem = (q: Aiguille, level: number, r: Rng): HorlogeItem => ({ ...base(2, level, "manipulation", 0.5, -0.4), kind: "aiguille", cible: q, depart: r.pick(["02:00", "03:00", "04:00", "08:00", "09:00", "10:00"]), prompt: ph.aiguille[q] });
const tourItem = (q: TourId, level: number, r: Rng): HorlogeItem => ({ ...base(q === "entier" ? 2 : q === "demi" ? 4 : 5, level, "manipulation", 0.6, -0.3), kind: "tour", cible: q, depart: r.pick(HEURES_NIVEAU[1]), prompt: ph.tour[q] });
function pareilItem(t: string, vers: "aiguilles" | "chiffres", n: number, level: number, r: Rng): HorlogeItem {
  return { ...base(n, level, "symbole", 1 / 3, 0.1), kind: "pareil", cible: t, vers, choix: r.shuffle([t, ...leurresAiguilles(t, r)]), prompt: ph.pareil[vers] };
}
function composerItem(t: string, n: number, level: number, r: Rng, ctx: Ctx): HorlogeItem {
  const { h: hh, m } = lue(t), dh = r.pick([-3, -2, -1, 1, 2, 3]);
  const de = n === 3 ? depuisMinutes(minutesDe(t) + dh * 60) : ecrite((hh + (Math.abs(dh) > 2 ? Math.sign(dh) : dh) + 24) % 24, (m + r.pick([-20, -10, 10, 20]) + 60) % 60);
  return { ...base(n, level, "symbole", 0.05, 0.1), kind: "composer", cible: t, depart: de, prompt: `${ph.composer(t, n === 3)}${premiers(ctx, n) ? ` ${ph.cloche}` : ""}` };
}
function agendaItem(id: string, level: number, r: Rng): HorlogeItem {
  const q = AGENDA.find((x) => x.id === id)!;
  return { ...base(3, level, "symbole", 1 / 3), kind: "agenda", cible: id, choix: r.shuffle([q.heure, ...leurresAiguilles(q.heure, r)]), prompt: `${q.histoire} ${ph.agenda}` };
}
function momentItem(id: string, level: number, r: Rng): HorlogeItem {
  const q = HEURES_DE.find((x) => x.id === id)!;
  return { ...base(3, level, "image", 1 / 3, -0.3), kind: "moment", cible: id, choix: r.shuffle([q.bonne.id, ...q.leurres.map((c) => c.id)]), prompt: ph.moment(q.dit) };
}
const chiffresItem = (t: string, level: number, r: Rng): HorlogeItem => ({ ...base(6, level, "symbole", 1 / 3), kind: "chiffres", cible: t, choix: r.shuffle([t, ...leurresChiffres(t, r)]), pause: TEMPS_DE_DIRE, prompt: ph.chiffres });
const reveilItem = (t: string, level: number, r: Rng): HorlogeItem => ({ ...base(6, level, "symbole", 1 / 3, -0.2), kind: "reveil", cible: t, choix: r.shuffle([t, ...leurresChiffres(t, r)]), prompt: ph.reveil(t) });
function soirItem(t: string, level: number, r: Rng): HorlogeItem {
  // le piège : quinze heures, et l'horloge sur le cinq
  const vrai = ecrite(numero(lue(t).h)), unites = lue(t).h % 10, piege = ecrite(unites || 10), autres = leurresAiguilles(vrai, r);
  const l = piege !== vrai ? [piege, ...autres.filter((x) => x !== piege)] : autres;
  return { ...base(6, level, "symbole", 1 / 3, 0.2), kind: "soir", cible: t, choix: r.shuffle([vrai, ...l.slice(0, 2)]), prompt: ph.soir(t) };
}

function tirer(level: number, r: Rng, ctx: Ctx): HorlogeItem {
  // une révision d'un niveau d'avant, une fois sur six
  const n = level > 1 && r.next() < 1 / 6 ? r.int(1, level - 1) : level, x = r.next(), t = HEURES_NIVEAU[n] ? r.pick(HEURES_NIVEAU[n]) : "";
  if (n === 1) return x < 0.38 ? reglerItem(t, 1, level, r, ctx) : x < 0.72 ? trouverItem(t, 1, level, r) : lireItem(t, 1, level, r);
  if (n === 2) {
    if (x < 0.14) return aiguilleItem(r.next() < 0.5 ? "petite" : "grande", level, r);
    if (x < 0.26) return tourItem("entier", level, r);
    return x < 0.52 ? trouverItem(t, 2, level, r) : x < 0.74 ? lireItem(t, 2, level, r) : reglerItem(t, 2, level, r, ctx);
  }
  if (n === 3) {
    if (x < 0.42) return pareilItem(t, r.next() < 0.5 ? "aiguilles" : "chiffres", 3, level, r);
    return x < 0.6 ? composerItem(t, 3, level, r, ctx) : x < 0.8 ? agendaItem(r.pick(AGENDA).id, level, r) : momentItem(r.pick(HEURES_DE).id, level, r);
  }
  if (n === 6) return x < 0.32 ? chiffresItem(r.pick(CHIFFRES), level, r) : x < 0.58 ? reveilItem(r.pick(CHIFFRES), level, r) : x < 0.8 ? soirItem(r.pick(APRES_MIDI), level, r) : composerItem(r.pick(CHIFFRES), 6, level, r, ctx);
  if (x < 0.12) return tourItem(n === 4 ? "demi" : r.next() < 0.5 ? "quart" : "moins", level, r);
  return x < 0.36 ? trouverItem(t, n, level, r) : x < 0.58 ? lireItem(t, n, level, r) : x < 0.8 ? reglerItem(t, n, level, r, ctx) : pareilItem(t, r.next() < 0.5 ? "aiguilles" : "chiffres", n, level, r);
}

// ---------- Les scènes ----------
interface EtatHorloge extends Etat { scene?: SceneEspace; reglable?: Reglable; /** ce qui reste à faire, éclairé : une flèche, la cloche */ guider?: () => string; /** Plume a dit quelle aiguille mettre */ aidee?: boolean }
const E = etats<EtatHorloge>();
const cadre = (...els: (Node | null)[]) => h("div", { class: "es-cadre" }, ...els);

/** Régler l'horloge, ou le réveil : rien n'est jugé avant la cloche. */
function rendreRegler(item: HorlogeItem, view: View) {
  let fini = false, guide = false;
  const chiffres = item.kind === "composer", n = chiffres && item.skill === COMPETENCE[6] ? 6 : 0;
  // en chiffres, on dit ce qui reste à changer : les heures d'abord, puis les minutes
  const dite = (t: string) => (n !== 6 ? ph.ca(t) : lue(t).h !== lue(item.cible).h ? ph.dabord(item.cible) : ph.puis(item.cible)), juste = (t: string) => (n === 6 ? t === item.cible : memeHeure(t, item.cible));
  const consigne = chiffres ? ph.composer(item.cible, n !== 6) : ph.regler(item.cible);
  const sonner = () => {
    if (fini || !s.el.isConnected) return;
    const t = s.heure();
    if (juste(t)) { fini = true; s.figer(); view.answer(true, s.el); } else E.rater(view, s.el, `${dite(t)} ${consigne}`, dite(t));
  };
  // La dernière aide : les flèches qui rapprochent, les aiguilles en pointillé ; puis, à l'heure, la cloche. Elle suit les gestes.
  const guider = () => {
    guide = true;
    const t = s.heure(), pret = juste(t), fleches = chiffres && !pret ? aFaire(t, item.cible, n === 6 ? 24 : 12) : [];
    s.el.querySelectorAll(".es-fleche").forEach((f) => glow(f, fleches.includes(f.getAttribute("aria-label")!)));
    s.el.querySelectorAll(".ho-cloche").forEach((c) => glow(c, pret));
    if (pret) return ph.pret;
    if (chiffres) return ph.fleche;
    s.fantome(item.cible);
    return item.seule ? ph.fantomeSeul : ph.fantome;
  };
  const change = (t: string) => {
    if (fini) return;
    // au premier niveau, la petite aiguille dit l'heure où elle se pose
    const suite = guide && guider() === ph.pret ? ph.pret : "";
    if (item.seule || suite) void view.say([item.seule ? ph.bulle(t) : "", suite].filter(Boolean).join(" "));
  };
  const s: Reglable = chiffres
    ? reveilMobile({ depart: item.depart!, minutes: n === 6 ? 10 : 0, heures: n === 6 ? [0, 23] : [1, 12], cloche: sonner, change })
    : horlogeMobile({ depart: item.depart!, pas: pasDe(item.cible), seule: item.seule, cloche: sonner, change,
      // après une aide, quand la grande aiguille est à sa place, tous les numéros sont pour la petite
      pourPetite: () => !!etat.aidee && lue(s.heure()).m === lue(item.cible).m });
  const etat: EtatHorloge = { scene: s, reglable: s, guider };
  E.poser(view, etat, cadre(s.el));
}
const horloges = (item: HorlogeItem, choisir: (t: string, b: HTMLElement) => void) => h("div", { class: "choices ho-horloges" }, ...item.choix!.map((t) => carte(t, `Une horloge : ${decrite(t, item.seule)}`, horlogeHTML(t, item.seule), choisir)));
const reveils = (item: HorlogeItem, choisir: (t: string, b: HTMLElement) => void) => h("div", { class: "choices ho-reveils" }, ...item.choix!.map((t) => carte(t, `Un réveil : ${t}`, reveilHTML(t), choisir)));
function carte(t: string, label: string, html: string, choisir: (t: string, b: HTMLElement) => void, dit?: string) {
  const b = h("button", { type: "button", class: "card pickcard", "data-t": t, "aria-label": label, ...(dit ? { "data-say": dit } : {}), html });
  b.addEventListener("click", () => choisir(t, b));
  return b;
}
const modele = (html: string, quoi: "cadran" | "reveil", label: string) => h("div", { class: `ho-modele ho-un-${quoi}`, role: "img", "aria-label": label, html });
const colonne = (row: HTMLElement, m?: HTMLElement) => h("div", { class: `ho-cartes${m ? " ho-avec-modele" : ""}` }, m ?? null, row);

/** Trois horloges, ou trois réveils : l'heure touchée est toujours dite, juste ou pas. */
function rendreChoix(item: HorlogeItem, view: View) {
  const bonne = item.kind === "agenda" ? AGENDA.find((x) => x.id === item.cible)!.heure : item.kind === "soir" ? ecrite(numero(lue(item.cible).h)) : item.cible;
  const enChiffres = item.kind === "reveil";
  const choisir = (t: string, b: HTMLElement) => {
    if (t === bonne) { view.answer(true, b); return; }
    if (item.kind === "trouver" && lue(item.cible).m === 0 && lue(t).m !== 0) { const non = ph.grandeSur(lue(t).m / 5); E.rater(view, b, `${non} ${ph.cherche(bonne)}`, non); return; }
    const ca = enChiffres ? ph.caChiffres(t) : ph.ca(t);
    // « même heure » : on ne dit pas laquelle chercher, ce serait lire à la place de l'enfant
    E.rater(view, b, `${ca} ${item.kind === "trouver" || item.kind === "agenda" ? ph.cherche(bonne) : ph.encore}`, ca);
  };
  const auxReveils = item.kind === "agenda" || item.kind === "reveil" || (item.kind === "pareil" && item.vers === "chiffres");
  const row = auxReveils ? reveils(item, choisir) : horloges(item, choisir);
  const m = item.kind === "soir" || (item.kind === "pareil" && item.vers === "aiguilles") ? modele(reveilHTML(item.cible), "reveil", `Un réveil : ${item.cible}`)
    : item.kind === "pareil" ? modele(horlogeHTML(item.cible), "cadran", `Une horloge : ${decrite(item.cible)}`) : undefined;
  E.poser(view, { cartes: () => Array.from(row.children) as HTMLElement[] }, colonne(row, m));
}
/** Dire l'heure tout haut, puis la bulle qui dit pareil : sur une horloge à aiguilles, ou sur un réveil. */
function rendreLire(item: HorlogeItem, view: View) {
  const chiffres = item.kind === "chiffres", dit = chiffres ? ph.dite : ph.bulle, ca = chiffres ? ph.caChiffres : ph.ca;
  const m = modele(chiffres ? reveilHTML(item.cible) : horlogeHTML(item.cible, item.seule), chiffres ? "reveil" : "cadran", chiffres ? `Un réveil : ${item.cible}` : `Une horloge : ${decrite(item.cible, item.seule)}`);
  const bulles = item.choix!.map((t, i) => ({ id: t, dit: dit(t), image: `corps/bulle-${COULEURS[i]}`, nom: `la bulle ${COULEURS[i]}` }));
  const rang = reponsesDites(bulles, ({ id }, b) => (id === item.cible ? view.answer(true, b) : E.rater(view, b, `${ca(id)} ${ph.encore}`, ca(id))));
  E.poser(view, { cartes: () => Array.from(view.stage.querySelectorAll<HTMLElement>(".vh-reponse")) }, h("div", { class: "mc-dire" }, m, h("div", { class: "mc-reponses" }, rang, ditToutSeul(item, view, m, "l'heure"))));
}
function rendreAiguille(item: HorlogeItem, view: View) {
  const q = item.cible as Aiguille;
  let fini = false;
  const s = deuxAiguilles(item.depart!, { cible: q, toucher: (x, b) => {
    if (fini) return;
    s.marquer(b);
    if (x === q) { fini = true; view.answer(true, b); } else E.rater(view, b, `${ph.aiguilleNon[q]} ${ph.chercheAiguille[q]}`, ph.aiguilleNon[q]);
  } });
  E.poser(view, { scene: s }, cadre(s.el));
}
function rendreTour(item: HorlogeItem, view: View) {
  const q = item.cible as TourId, n = TOURS[q].numero;
  const s = tourMobile(item.depart!, q, {
    fini: () => view.answer(true, s.el),
    // rien n'est compté faux : le doigt se lève souvent en route
    leve: (ou) => void view.say(ou === "debut" ? ph.prendre : ou === "avant" ? ph.jusque(n) : ph.depasse(n)),
  });
  E.poser(view, { scene: s }, cadre(s.el));
}
const MOMENT_CIEL: Record<string, string> = { "huit-matin": "matin", "dix-matin": "matin", midi: "midi", "quatre-aprem": "apresmidi", "sept-soir": "soir", minuit: "nuit" };
function rendreMoment(item: HorlogeItem, view: View) {
  const q = HEURES_DE.find((x) => x.id === item.cible)!, cartes = [q.bonne, ...q.leurres];
  const row = h("div", { class: "choices ho-images" }, ...item.choix!.map((id) => { const c = cartes.find((x) => x.id === id)!; return carte(id, Maj(c.nom), emoji(c.image), (x, b) => (x === q.bonne.id ? view.answer(true, b) : E.rater(view, b, `${ph.momentNon[x]} ${ph.encore}`, ph.momentNon[x])), `${Maj(c.nom)}.`); }));
  const m = h("div", { class: "ho-moment", role: "img", "aria-label": `Il est ${q.dit}` }, h("span", { class: "ho-ciel", html: imgHTML(`temps/ciel-${MOMENT_CIEL[q.id]}`) }), h("span", { class: "ho-modele ho-un-cadran", html: horlogeHTML(q.heure) }));
  E.poser(view, { cartes: () => Array.from(row.children) as HTMLElement[] }, h("div", { class: "ho-cartes" }, m, row));
}

// Les quatre aides de Plume : la question redite, où regarder (ou quoi faire d'abord), une réponse de moins (ou le numéro qui
// s'allume), puis la réponse qui brille.
function aider(item: HorlogeItem, step: number, etat?: EtatHorloge): string {
  const regle = etat?.reglable && (item.kind === "regler" || item.kind === "composer");
  if (step === 1) return regle && !item.prompt.includes(ph.cloche) ? `${item.prompt} ${ph.cloche}` : item.prompt;
  if (etat) etat.aidee = true;
  // l'heure est déjà la bonne : il ne manque que la cloche
  if (regle && (step === 4 || (item.skill === COMPETENCE[6] ? etat!.reglable!.heure() === item.cible : memeHeure(etat!.reglable!.heure(), item.cible)))) return etat!.guider!();
  const cartes = etat?.cartes?.() ?? [], t = item.cible;
  const fleche = (nom: string) => { etat?.scene?.el.querySelectorAll<SVGGElement>(".es-fleche").forEach((f) => glow(f, f.getAttribute("aria-label")!.startsWith(nom))); return ph.fleche; };
  switch (item.kind) {
    case "regler": {
      const r = etat!.reglable!, { m } = lue(t);
      // la grande aiguille d'abord : la petite ne tient entre deux numéros que quand la grande est à sa place
      const grande = m !== 0 && lue(r.heure()).m !== m;
      if (step === 3) r.numero(grande ? m / 5 : m === 0 ? numero(lue(t).h) : 0);
      return grande ? ph.metsGrande[m] : step === 3 && m === 0 ? ph.numero : ph.metsPetite(t);
    }
    case "composer": {
      if (step === 2) return ph.avant(t);
      return item.skill !== COMPETENCE[6] ? ph.metsDevant(numero(lue(t).h)) : lue(etat!.reglable!.heure()).h !== lue(t).h ? ph.dabord(t) : ph.puis(t);
    }
    case "trouver": {
      if (step === 2) return ph.cherchePetite(t);
      if (step === 3) { const moins = ecarter(cartes, t); return item.seule ? (moins ? ph.uneDeMoins : ph.regardePetite) : ph.chercheGrande[lue(t).m]; }
      eclairer(cartes, t); return ph.horlogeBrille;
    }
    case "lire": {
      if (step === 2) return ph.regardePetite;
      if (step === 3) { ecarter(cartes, t); return item.seule ? ph.uneDeMoins : ph.grande[lue(t).m]; }
      eclairer(cartes, t); return ph.bulleBrille;
    }
    case "aiguille": {
      const q = t as Aiguille;
      if (step < 4) return ph.aiguilleOu[step === 2 ? q : q === "petite" ? "grande" : "petite"]; // l'une, puis l'autre
      etat?.scene?.boutons(q).forEach((b) => glow(b)); return ph.la;
    }
    case "tour": return step === 2 ? ph.prendre : step === 3 ? ph.jusque(TOURS[t as TourId].numero) : fleche("Avancer");
    case "pareil": {
      const vers = item.vers!;
      if (step === 2) return vers === "aiguilles" ? ph.avant(t) : ph.regardePetite;
      if (step === 3) { ecarter(cartes, t); return ph.ilEst(t); }
      eclairer(cartes, t); return vers === "aiguilles" ? ph.horlogeBrille : ph.reveilBrille;
    }
    case "agenda": {
      const q = AGENDA.find((x) => x.id === t)!;
      if (step === 2) return ph.cherche(q.heure);
      if (step === 3) { ecarter(cartes, q.heure); return ph.devant(numero(lue(q.heure).h)); }
      eclairer(cartes, q.heure); return ph.reveilBrille;
    }
    case "moment": {
      const q = HEURES_DE.find((x) => x.id === t)!;
      if (step === 2) return ph.momentAide;
      if (step === 3) return ecarter(cartes, q.bonne.id) ? ph.uneDeMoins : ph.momentAide;
      eclairer(cartes, q.bonne.id); return ph.carteBrille;
    }
    case "chiffres": {
      if (step === 2) return ph.avant(t);
      if (step === 3) { ecarter(cartes, t); return ph.apres; }
      eclairer(cartes, t); return ph.bulleBrille;
    }
    case "reveil": {
      if (step === 2) return ph.dabord(t);
      if (step === 3) return ph.puis(t);
      eclairer(cartes, t); return ph.reveilBrille;
    }
    case "soir": {
      const vrai = ecrite(numero(lue(t).h));
      if (step === 2) return ph.continue;
      if (step === 3) { ecarter(cartes, vrai); return ph.douzeEt(t); }
      eclairer(cartes, vrai); return ph.horlogeBrille;
    }
  }
}
/** Les flèches qui rapprochent le réveil de l'heure cherchée, par le chemin le plus court (de douze à une heure : « Plus »).
 *  tour : après combien d'heures les heures recommencent. */
function aFaire(de: string, a: string, tour: number): string[] {
  const x = lue(de), y = lue(a), sens = (d: number, n: number) => (((d % n) + n) % n <= n / 2 ? "Plus" : "Moins"), out: string[] = [];
  if (x.h !== y.h) out.push(`${sens(y.h - x.h, tour)} : les heures`);
  if (x.m !== y.m) out.push(`${sens(y.m - x.m, 60)} : les minutes`);
  return out;
}

const GOMMETTES: Record<string, [string, string]> = {
  "TEMPS.HEURE": ["pile", "Celle-ci, c'est parce que tu sais lire l'heure sur une horloge."],
  "TEMPS.NUMERIQUE": ["reveil", "Celle-ci, c'est parce que tu sais lire l'heure sur un réveil."],
  "TEMPS.DEMIE": ["demie", "Celle-ci, c'est pour les demi-heures : un demi-tour de la grande aiguille."],
  "TEMPS.QUARTS": ["quart", "Celle-ci, c'est pour les quarts d'heure : un quart de tour de la grande aiguille."],
  "TEMPS.MINUTES": ["minutes", "Celle-ci, c'est parce que tu lis l'heure comme sur une tablette."],
};

const decouvertes = new WeakSet<Ctx>();

export const horloge: ActivityModule<HorlogeItem> = {
  id: "horloge", title: "L'horloge de Nova", court: "L'horloge", domain: "ciel", island: "ciel", host: "nova",
  maxLevel: 6, items: 6,
  skills: [...new Set(Object.values(COMPETENCE))],
  card: `<span style="display:block;width:1em;height:1em">${horlogeHTML("10:10").replace("ho-svg", "ho-svg ho-mini")}</span>`,
  pitch: "L'horloge, avec Nova, pour apprendre à lire l'heure.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => `${it.kind}:${it.cible}:${it.vers ?? ""}`,

  generate(level, ctx) {
    const r = ctx.rng;
    // Tests de bout en bout : les prochains exercices, imposés (__archipelTest.horloge = [{ kind: "regler", cible: "03:00" }]).
    const voulu = (globalThis as { __archipelTest?: { horloge?: Impose[] } }).__archipelTest?.horloge?.shift();
    return voulu ? impose(voulu, level, r, ctx) : tirer(level, r, ctx);
  },

  render(item, view) {
    switch (item.kind) {
      case "regler": case "composer": return rendreRegler(item, view);
      case "lire": case "chiffres": return rendreLire(item, view);
      case "aiguille": return rendreAiguille(item, view);
      case "tour": return rendreTour(item, view);
      case "moment": return rendreMoment(item, view);
      default: rendreChoix(item, view);
    }
  },

  hint(item, step, view) { return E.aide(view, aider(item, step, E.de(view))); },

  success(item) {
    const t = item.cible, rappel = item.seule ? ph.petite(t) : ph.grande[lue(t).m];
    switch (item.kind) {
      case "aiguille": return ph.aiguilleOui[t as Aiguille];
      case "tour": {
        const q = t as TourId, n = minutesDe(item.depart!);
        return `${ph.tourOui[q]} ${ph.ilEst(depuisMinutes(n + TOURS[q].degres / 6))}`;
      }
      case "agenda": return `Oui ! ${ph.ilEst(AGENDA.find((x) => x.id === t)!.heure)}`;
      case "moment": return `Oui ! ${HEURES_DE.find((x) => x.id === t)!.oui}`;
      case "chiffres": case "reveil": return `Oui ! ${ph.ilEstChiffres(t)}`;
      case "composer": return `Oui ! ${item.skill === COMPETENCE[6] ? ph.ilEstChiffres(t) : ph.ilEst(t)}`;
      case "soir": return ph.soirOui(t);
      default: return `Oui ! ${ph.ilEst(t)} ${rappel}`;
    }
  },
  // l'horloge à l'heure, le tour qui vient de finir : la fête les laisse voir
  feteDiscrete: (item) => item.kind === "regler" || item.kind === "composer" || item.kind === "tour",

  // avant la toute première question : la petite aiguille parle ; elle revient tant que l'enfant n'a pas répondu à quatre
  avant(item, ctx, dire) {
    const vues = ctx.profile.skills?.["TEMPS.HEURE"]?.n ?? 0;
    if (item.skill !== "TEMPS.HEURE" || vues >= 4 || decouvertes.has(ctx)) return null;
    decouvertes.add(ctx);
    return decouverte(dire);
  },
  cloture: (ctx, dire) => coucou(ctx.rng, ctx.rng.int(2, (ctx.profile.stairs?.horloge?.level ?? 1) > 3 ? 8 : 5), dire),

  sticker(summary) {
    const last = summary.last as HorlogeItem | null, [ref, reason] = GOMMETTES[last?.skill ?? "TEMPS.HEURE"] ?? GOMMETTES["TEMPS.HEURE"];
    return { kind: "horloge", ref, reason, svg: horlogeStickerSVG(ref) };
  },

  tip(item) {
    switch (item.kind) {
      case "regler": return "accrochez une vraie horloge à aiguilles au mur, à sa hauteur, et regardez-la ensemble.";
      case "trouver": case "lire": return item.seule ? "la petite aiguille d'abord : à elle seule, elle dit déjà l'heure." : "laissez-le chercher la petite aiguille d'abord, puis la grande.";
      case "aiguille": return "la petite dit l'heure, la grande dit les minutes : montrez-les sur votre montre.";
      case "tour": return item.cible === "entier" ? "regardez ensemble l'horloge avant et après le dessin animé : la grande aiguille a tourné." : "coupez une pizza ou une galette en deux, puis en quatre : une demie, un quart.";
      case "pareil": case "composer": return "à la maison, comparez l'horloge du mur et celle du four : disent-elles la même heure ?";
      case "agenda": return "donnez-lui un rendez-vous : « À cinq heures, on goûte. Tu me préviens ? »";
      case "moment": return "les heures de chez vous comptent plus que les nôtres : dites-lui à quelle heure vous dînez.";
      case "soir": return "sur une horloge à aiguilles, trois heures de la nuit et trois heures de l'après-midi, c'est pareil : demandez-lui pourquoi.";
      default: return "demandez-lui l'heure plusieurs fois par jour : elle est écrite sur la tablette, le four, la voiture.";
    }
  },
};

interface Impose { kind: Kind; cible: string; vers?: "aiguilles" | "chiffres"; seule?: boolean; depart?: string }
function impose(v: Impose, level: number, r: Rng, ctx: Ctx): HorlogeItem {
  const n = v.seule ? 1 : /^\d/.test(v.cible) ? niveauDe(v.cible) : 2;
  const it = ((): HorlogeItem => {
    switch (v.kind) {
      case "regler": return reglerItem(v.cible, n, level, r, ctx);
      case "trouver": return trouverItem(v.cible, n, level, r);
      case "lire": return lireItem(v.cible, n, level, r);
      case "aiguille": return aiguilleItem(v.cible as Aiguille, level, r);
      case "tour": return tourItem(v.cible as TourId, level, r);
      case "pareil": return pareilItem(v.cible, v.vers ?? "aiguilles", n === 2 ? 3 : n, level, r);
      case "composer": return composerItem(v.cible, level >= 6 ? 6 : 3, level, r, ctx);
      case "agenda": return agendaItem(v.cible, level, r);
      case "moment": return momentItem(v.cible, level, r);
      case "chiffres": return chiffresItem(v.cible, level, r);
      case "reveil": return reveilItem(v.cible, level, r);
      case "soir": return soirItem(v.cible, level, r);
    }
  })();
  return v.depart ? { ...it, depart: v.depart } : it;
}

/** La gommette : une petite horloge à l'heure de la compétence, ou le réveil. */
export function horlogeStickerSVG(ref = "pile"): string {
  const HEURE: Record<string, string> = { pile: "03:00", demie: "03:30", quart: "03:15" };
  const dedans = HEURE[ref]
    ? `<g transform="translate(8 8) scale(0.09)">${horlogeHTML(HEURE[ref]).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>`
    : `<circle cx="35" cy="35" r="29.5" fill="#33439A"/><g transform="translate(8 17) scale(0.0965)">${reveilHTML(ref === "minutes" ? "14:35" : "08:00").replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>`;
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/>${dedans}</svg>`;
}

// Toutes les phrases que l'activité peut dire (pour la voix naturelle). Une famille par sorte d'heure : la voix enregistre
// alors des phrases entières, jamais recollées.
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, ...textes: (string | undefined)[]) => { for (const text of textes) if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `horloge:${fam}`, text }); } };
  const SORTES: [string, string[]][] = [["pile", HEURES_NIVEAU[1]], ["demie", HEURES_NIVEAU[4]], ["quart", HEURES_NIVEAU[5]]];
  for (const [f, ts] of SORTES) for (const t of ts) {
    add(`trouver-${f}`, ph.trouver(t)); add(`regler-${f}`, ph.regler(t)); add(`bulle-${f}`, ph.bulle(t)); add(`oui-${f}`, `Oui ! ${ph.ilEst(t)}`); add(`erreur-${f}`, ph.ca(t)); add(`cherche-${f}`, ph.cherche(t)); add(`mets-${f}`, ph.metsPetite(t)); add(`ou-${f}`, ph.cherchePetite(t)); if (f === "pile") add("ou", ph.petite(t));
  }
  add("consigne", ph.cloche, ph.pret, ph.lire, ph.chiffres, ph.pareil.aiguilles, ph.pareil.chiffres, ph.agenda, ...Object.values(ph.aiguille), ...Object.values(ph.tour));
  add("reussite", ...Object.values(ph.aiguilleOui), ...Object.values(ph.tourOui));
  add("aiguilles", ...Object.values(ph.grande), ...Object.values(ph.metsGrande), ...Object.values(ph.chercheGrande), ph.regardePetite, ph.numero, ph.fantome, ph.fantomeSeul, ...Object.values(ph.aiguilleOu), ph.prendre, ph.avant("08:00"), ph.apres, ph.momentAide, ph.continue, ph.horlogeBrille, ph.reveilBrille, ph.bulleBrille, ph.carteBrille, ph.la, ph.fleche, ph.uneDeMoins, ph.encore);
  for (const q of ["petite", "grande"] as const) add("erreur", `${ph.aiguilleNon[q]} ${ph.chercheAiguille[q]}`);
  for (let n = 1; n <= 11; n++) add("erreur", ph.grandeSur(n));
  for (const { numero: n } of Object.values(TOURS)) { add("aide", ph.jusque(n)); if (n !== 12) add("aide", ph.depasse(n)); }
  for (const t of HEURES_NIVEAU[1]) add("composer", ph.composer(t, true), ph.metsDevant(numero(lue(t).h)));
  for (const r of AGENDA) { add("agenda", r.histoire); add("aide", ph.devant(numero(lue(r.heure).h))); }
  for (const q of HEURES_DE) { add("moment", ph.moment(q.dit), `Oui ! ${q.oui}`); for (const c of [q.bonne, ...q.leurres]) add("moment", `${Maj(c.nom)}.`, ph.momentNon[c.id]); }
  // l'heure en chiffres
  for (const t of CHIFFRES) { const q = lue(t).h < 14 ? "a" : "b"; add(`chiffres-reveil-${q}`, ph.reveil(t)); add(`chiffres-composer-${q}`, ph.composer(t, false)); add("chiffres-bulle", ph.dite(t)); add("chiffres-oui", `Oui ! ${ph.ilEstChiffres(t)}`); add("chiffres-aide", ph.dabord(t), ph.puis(t)); }
  for (const t of CHIFFRES) add(`chiffres-erreur-${lue(t).h < 14 ? "a" : "b"}`, ph.caChiffres(t));
  for (const t of APRES_MIDI) { add("soir", ph.soir(t), ph.soirOui(t)); add("aide", ph.douzeEt(t)); }
  // les scènes du début et de la fin
  add("scene", DECOUVERTE.texte, DECOUVERTE.encore, DECOUVERTE.fin, COUCOU.texte, COUCOU.encore, COUCOU.cherche);
  for (let n = 2; n <= 8; n++) add("scene", COUCOU.oui(n));
  for (const [, t] of Object.values(GOMMETTES)) add("gommette", t);
  return out;
}
export const HORLOGE_CSS = `${HORLOGE_SCENE_CSS}
.ho-moment{flex:none;display:flex;align-items:center;justify-content:center;gap:max(14px,calc(var(--u) * 30))}
.ho-ciel{flex:none;display:block;width:max(200px,calc(var(--u) * 330));aspect-ratio:400/300}
.ho-ciel img{display:block;width:100%;height:100%;object-fit:contain;border-radius:max(14px,calc(var(--u) * 24))}
@media (orientation:portrait){.ho-ciel{width:max(260px,calc(var(--u) * 380))}}
`;
