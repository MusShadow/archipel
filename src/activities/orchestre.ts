// Île de l'Atelier — « L'orchestre de Kiki » (livraison 6, lot 5 ; décision D33). Quarante-cinq instruments, avec de vrais
// enregistrements, « des plus connus aux plus difficiles à reconnaître » (le propriétaire). Les dix premiers, l'enfant les connaît
// déjà : ils se voient et s'écoutent dès le début. Les autres se voient d'abord, et se reconnaissent les yeux fermés au niveau
// d'après :
//   1. les plus connus : trouver le violon, reconnaître un son très différent des autres ;
//   2. leurs sons, d'autres noms (la harpe, le saxophone…), et comment on en joue ;
//   3. le son de ceux-là, les noms de ceux qu'on connaît moins (le trombone, le banjo…) ;
//   4. leurs sons ; un son grave ou aigu, fort ou doux, long ou court ;
//   5. les plus rares (le basson, le sitar…), et des sons qui se ressemblent ;
//   6. le son des plus rares ; les familles : cordes, vents, percussions.
// Un instrument nouveau se présente toujours avant qu'on en parle : trois à la fois au début d'une partie (la parade), ou un
// seul, juste avant sa première question. À la fin, l'enfant fait jouer son orchestre.
//
// Le son s'écrit dans la phrase (« Écoute. ♪violon♪ Quel instrument joue ? », src/musique.ts) : l'oreille le rejoue avec elle.
import { app } from "../app";
import type { Rng } from "../core";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { joue } from "../musique";
import {
  AVEC_DES_CLES, COUPLES, FAMILLES, GESTES, GESTES_FAUX, IDS_FAMILLES, INSTRUMENT, INSTRUMENTS, PARTIES, QUALITES, SUR_L_IMAGE_DU_GESTE, aEcouterEnsemble, commentJouer, contraire, coupleDe, decrire, deFamille, duRang, nomLargeDe, piegesDe, seRessemblent, sonDe,
  type Couple, type FamilleDemandee, type Geste, type Instrument, type Qualite, type Rang,
} from "../orchestre";
import { niveauMax, nombreDeChoix } from "../parcours";
import { h } from "../ui";
import { Maj } from "./corps_scene";
import { ecarter, eclairer, etats, type Etat } from "./etats";
import { CONCERT, ORCHESTRE_SCENE_CSS, PARADE, concert, instrumentHTML, kiosque, nouvel, parade, presentation, rencontre } from "./orchestre_scene";
import { TEMPS_DE_DIRE, ditToutSeul, reponsesDites } from "./voix_haute";
import { imgHTML } from "../design/dessins";

export type Kind = "nommer" | "dire" | "geste" | "qui-geste" | "ecouter" | "quel-son" | "comparer" | "son" | "famille" | "intrus";
export interface OrchestreItem extends Item {
  kind: Kind;
  /** l'instrument dont on parle, ou qu'on entend */
  cible: string;
  /** les réponses proposées : des instruments, des gestes, des familles, ou les deux sons à comparer */
  choix: string[];
  /** un son grave, aigu, fort… : celui qu'on cherche, ou celui qu'on entend */
  qualite?: Qualite;
}

// ---------- Ce que dit Plume ----------
const plusieurs = (x: Instrument) => x.nom.startsWith("les ");
export const PHRASES_ORCHESTRE = {
  ou: (x: Instrument) => `${plusieurs(x) ? "Où sont" : "Où est"} ${x.nom} ?`,
  voila: (x: Instrument) => `Oui ! Voilà ${x.nom}.`,
  ca: (x: Instrument) => `Ça, ${plusieurs(x) ? "ce sont" : "c'est"} ${x.nom}.`,
  voici: (x: Instrument) => `Voici ${x.nom}.`,
  bulle: (x: Instrument) => `${Maj(x.nom)}.`,
  encore: "Cherche encore.",
  ecoute: "Écoute.",
  quel: "Quel instrument joue ?",
  dire: "Comment s'appelle cet instrument ? Dis son nom tout haut. Puis cherche la bulle qui dit pareil.",
  regardeBien: "Regarde bien, et écoute encore.",
  comment: "Comment en joue-t-on ?",
  quelGeste: {
    souffler: "Dans quel instrument est-ce qu'on souffle ?", taper: "Sur quel instrument est-ce qu'on tape ?", secouer: "Quel instrument est-ce qu'on secoue ?", frotter: "Quel instrument a des cordes qu'on frotte ?",
    gratter: "Quel instrument a des cordes qu'on gratte ?", pincer: "Quel instrument a des cordes qu'on pince ?", appuyer: "Quel instrument a des touches ?",
  } as Record<Geste, string>,
  gesteNon: {
    souffler: "Ici, on ne souffle pas.", taper: "Ici, on ne tape pas.", secouer: "Ici, on ne secoue pas.", frotter: "Ici, il n'y a pas de cordes à frotter.",
    gratter: "Ici, il n'y a pas de cordes à gratter.", pincer: "Ici, il n'y a pas de cordes à pincer.", appuyer: "Ici, il n'y a pas de touches.",
  } as Record<Geste, string>,
  regardeInstrument: "Regarde bien l'instrument, et essaie encore.",
  leSon: "Cherche le son qui va avec.",
  deux: "Écoute ces deux sons.",
  est: { hauteur: "Est-ce un son grave, ou un son aigu ?", force: "Est-ce un son fort, ou un son doux ?", duree: "Est-ce un son long, ou un son court ?" } as Record<Couple, string>,
  famille: "Dans quelle famille faut-il ranger cet instrument ?",
  intrus: "Trois de ces instruments sont de la même famille. Touche celui qui n'en est pas.",
  // les aides
  ecouteEncore: "Écoute encore.",
  aCherche: "Écoute l'instrument qu'on cherche.",
  celuiCi: "Écoute cet instrument.",
  yATil: "Regarde bien l'instrument : y a-t-il des cordes, des touches, un endroit où souffler ?",
  regle: "Est-ce qu'on souffle dedans, est-ce qu'on tape dessus, ou est-ce qu'il a des cordes ?",
  aTrouver: "Et voici le son à trouver.",
  explique: { hauteur: "Un gros ours fait un son grave. Un petit oiseau fait un son aigu.", force: "Le lion rugit très fort. La souris fait un son tout doux.", duree: "Un son long, c'est comme un long serpent. Un son court s'arrête tout de suite." } as Record<Couple, string>,
  memeSon: "Cherche le même son.",
  chacun: "Regarde comment on joue de chacun.",
  unDeMoins: "Ce n'est pas celui-là. Regarde ceux qui restent.",
  sonDeMoins: "Ce n'est pas celui-là. Écoute ceux qui restent.",
  uneDeMoins: "Ce n'est pas celle-là. Regarde celles qui restent.",
  bulleDeMoins: "Ce n'est pas cette bulle. Écoute celles qui restent.",
  brille: "C'est celui qui brille.",
  brilleCarte: "C'est celle qui brille.",
  brilleBulle: "C'est la bulle qui brille.",
};
const ph = PHRASES_ORCHESTRE;
const COULEURS_BULLES = ["rose", "jaune", "bleue"], BOITES: [string, string][] = [["corail", "la boîte à musique corail"], ["or", "la boîte à musique dorée"], ["lagon", "la boîte à musique verte"]];

// ---------- Les instruments que l'enfant connaît ----------
/** Dans la mémoire des objets (host.ts) : la date où l'enfant a rencontré l'instrument, à côté de celle où il l'a revu. */
const RENCONTRE = "+";
export const dejaRencontre = (ctx: Ctx, id: string): boolean => !!ctx.objets?.[RENCONTRE + id];
export const marquer = (ctx: Ctx, id: string) => { if (ctx.objets) ctx.objets[RENCONTRE + id] = Date.now(); };
/** Entendu dans une scène : gardé tout de suite (l'enfant peut revenir à la carte avant la première question). */
const retenir = (ctx: Ctx) => (id: string) => { marquer(ctx, id); app.save(); };
/** Ceux d'un rang dont on peut parler : le premier rang en entier, puis ceux qu'il a rencontrés (tous, tant qu'il y en a peu). */
export function connus(ctx: Ctx, rang: Rang): Instrument[] {
  const l = duRang(rang), vus = l.filter((x) => rang === 1 || dejaRencontre(ctx, x.id));
  return vus.length >= 3 ? vus : l;
}
/** Jusqu'à quel rang chaque niveau présente de nouveaux instruments. */
const RANG_DU_NIVEAU: Rang[] = [1, 1, 2, 3, 3, 4, 4];
/** Un instrument parmi ceux que l'enfant n'a pas revus depuis le plus longtemps. */
function tirer(ctx: Ctx, r: Rng, l: readonly Instrument[]): Instrument {
  const o = ctx.objets ?? {}, tri = r.shuffle([...l]).sort((a, b) => (o[a.id] ?? 0) - (o[b.id] ?? 0));
  return r.pick(tri.slice(0, Math.max(1, Math.ceil(tri.length / 2))));
}
const jusquA = (rang: Rang): Instrument[] => INSTRUMENTS.filter((x) => x.rang <= rang);

// ---------- Les exercices ----------
type Tirage = { ctx: Ctx; r: Rng; level: number };
const base = (level: number, skill: string, x: Instrument, plus: number, n: number) => ({ level, skill, difficulty: -1 + (x.rang - 1) * 0.45 + plus, guess: 1 / n, cible: x.id });
const S = { nommer: "ART.MUSIQUE.NOMMER", geste: "ART.MUSIQUE.GESTE", ecouter: "ART.MUSIQUE.ECOUTER", son: "ART.MUSIQUE.SON", familles: "ART.MUSIQUE.FAMILLES" };
/** Deux autres instruments, aussi connus que lui : aux premiers niveaux, qui ne lui ressemblent pas ; ensuite, un voisin (mais pas
 *  un nom plus large que le sien, qui serait juste aussi). */
function autres(x: Instrument, t: Tirage, n: number): string[] {
  const l = t.r.shuffle(jusquA(x.rang).filter((y) => y.id !== x.id && !nomLargeDe(y.id, x.id))), voisin = t.level >= 4 ? l.find((y) => seRessemblent(x.id, y.id)) : undefined, out: Instrument[] = voisin ? [voisin] : [];
  for (const y of l) if (out.length < n && !out.includes(y) && !seRessemblent(x.id, y.id) && !out.some((z) => seRessemblent(z.id, y.id))) out.push(y);
  return out.map((y) => y.id);
}
export function nommerItem(x: Instrument, t: Tirage): OrchestreItem {
  const n = nombreDeChoix(t.ctx.profile, S.nommer, 3);
  return { ...base(t.level, S.nommer, x, 0, n), form: "image", kind: "nommer", choix: t.r.shuffle([x.id, ...autres(x, t, n - 1)]), prompt: ph.ou(x) };
}
export function direItem(x: Instrument, t: Tirage): OrchestreItem {
  const n = nombreDeChoix(t.ctx.profile, S.nommer, 3);
  return { ...base(t.level, S.nommer, x, 0.4, n), form: "symbole", kind: "dire", choix: t.r.shuffle([x.id, ...autres(x, t, n - 1)]), pause: TEMPS_DE_DIRE, prompt: ph.dire };
}
export function gesteItem(x: Instrument, t: Tirage): OrchestreItem {
  const n = nombreDeChoix(t.ctx.profile, S.geste, 3), g = x.geste!;
  return { ...base(t.level, S.geste, x, 0.1, n), form: "image", kind: "geste", choix: t.r.shuffle([g, ...t.r.shuffle(GESTES_FAUX[g]).slice(0, n - 1)]), prompt: `${ph.voici(x)} ${ph.comment}` };
}
export function quiGesteItem(x: Instrument, t: Tirage): OrchestreItem {
  const n = nombreDeChoix(t.ctx.profile, S.geste, 3), g = x.geste!, l = t.r.shuffle(jusquA(x.rang).filter((y) => y.geste && GESTES_FAUX[g].includes(y.geste) && !(g === "appuyer" && AVEC_DES_CLES.includes(y.id))));
  return { ...base(t.level, S.geste, x, 0.2, n), form: "symbole", kind: "qui-geste", choix: t.r.shuffle([x.id, ...l.slice(0, n - 1).map((y) => y.id)]), prompt: ph.quelGeste[g] };
}
export function ecouterItem(x: Instrument, t: Tirage, piege = false): OrchestreItem {
  const n = nombreDeChoix(t.ctx.profile, S.ecouter, 3), facile = t.level <= 2, l = t.r.shuffle(jusquA(piege && x.rang < 3 ? 3 : x.rang).filter((y) => aEcouterEnsemble(x, y, facile)));
  const voisin = piege ? l.find((y) => piegesDe(x.id).includes(y.id)) : undefined, out: Instrument[] = voisin ? [voisin] : [];
  // les deux autres ne se confondent pas non plus entre eux
  for (const y of l) if (out.length < n - 1 && !out.includes(y) && (piege || !piegesDe(x.id).includes(y.id)) && out.every((z) => z.timbre !== y.timbre)) out.push(y);
  return { ...base(t.level, S.ecouter, x, 0.7 + (piege && voisin ? 0.5 : 0) - (facile ? 0.2 : 0), n), form: "symbole", kind: "ecouter", choix: t.r.shuffle([x.id, ...out.map((y) => y.id)]), prompt: `${ph.ecoute} ${joue(x.id)} ${ph.quel}` };
}
export function quelSonItem(x: Instrument, t: Tirage): OrchestreItem {
  const n = nombreDeChoix(t.ctx.profile, S.ecouter, 3), l = t.r.shuffle(jusquA(x.rang).filter((y) => aEcouterEnsemble(x, y) && !piegesDe(x.id).includes(y.id))), out: Instrument[] = [];
  for (const y of l) if (out.length < n - 1 && out.every((z) => z.timbre !== y.timbre)) out.push(y);
  return { ...base(t.level, S.ecouter, x, 0.9, n), form: "image", kind: "quel-son", choix: t.r.shuffle([x.id, ...out.map((y) => y.id)]), pause: 300, prompt: `${ph.voici(x)} ${ph.leSon}` };
}
export function comparerItem(x: Instrument, q: Qualite, t: Tirage): OrchestreItem {
  return { ...base(t.level, S.son, INSTRUMENT.piano, 0.9, 2), cible: x.id, form: "image", kind: "comparer", qualite: q, choix: t.r.shuffle([q, contraire(q)]), pause: 300, prompt: `${ph.deux} ${QUALITES[q].lequel}` };
}
export function sonItem(x: Instrument, q: Qualite, t: Tirage): OrchestreItem {
  return { ...base(t.level, S.son, INSTRUMENT.piano, 1.2, 2), cible: x.id, form: "symbole", kind: "son", qualite: q, choix: [...COUPLES[coupleDe(q)].deux], prompt: `${ph.ecoute} ${joue(sonDe(x.id, q))} ${ph.est[coupleDe(q)]}` };
}
export function familleItem(x: Instrument, t: Tirage): OrchestreItem {
  return { ...base(t.level, S.familles, x, 0.8, 3), form: "image", kind: "famille", choix: [...IDS_FAMILLES], prompt: `${ph.voici(x)} ${ph.famille}` };
}
export function intrusItem(x: Instrument, f: FamilleDemandee, t: Tirage): OrchestreItem {
  const trois: Instrument[] = [];
  for (const y of t.r.shuffle(deFamille(f).filter((y) => y.rang <= Math.max(3, x.rang)))) if (trois.length < 3 && !trois.some((z) => seRessemblent(z.id, y.id))) trois.push(y);
  return { ...base(t.level, S.familles, x, 1.1, 4), form: "symbole", kind: "intrus", choix: t.r.shuffle([x.id, ...trois.map((y) => y.id)]), prompt: ph.intrus };
}
/** La famille des trois autres, quand on cherche l'intrus. */
export const familleDesAutres = (it: OrchestreItem): FamilleDemandee => INSTRUMENT[it.choix.find((id) => id !== it.cible)!].famille as FamilleDemandee;

interface Impose { kind: Kind; cible: string; qualite?: Qualite; famille?: FamilleDemandee; choix?: string[] }
function impose(v: Impose, t: Tirage): OrchestreItem {
  const x = INSTRUMENT[v.cible], q = v.qualite ?? "grave";
  const it = v.kind === "nommer" ? nommerItem(x, t) : v.kind === "dire" ? direItem(x, t) : v.kind === "geste" ? gesteItem(x, t) : v.kind === "qui-geste" ? quiGesteItem(x, t) : v.kind === "ecouter" ? ecouterItem(x, t, t.level >= 5)
    : v.kind === "quel-son" ? quelSonItem(x, t) : v.kind === "comparer" ? comparerItem(x, q, t) : v.kind === "son" ? sonItem(x, q, t) : v.kind === "famille" ? familleItem(x, t) : intrusItem(x, v.famille ?? (x.famille === "cordes" ? "vents" : "cordes"), t);
  return v.choix ? { ...it, choix: v.choix } : it;
}

// ---------- Ce que voit l'enfant ----------
interface EtatOrchestre extends Etat { boite?: HTMLElement }
const etat = etats<EtatOrchestre>();
const cartesDe = (boite: HTMLElement) => () => Array.from(boite.querySelectorAll<HTMLElement>("[data-t]"));
/** Des cartes d'images : `dire`, ce que l'hôte lit après la question (rien : l'image se suffit). */
function cartes(cls: string, l: { id: string; nom: string; html: string; dire?: string }[], choisir: (id: string, b: HTMLElement) => void): HTMLElement {
  return h("div", { class: `or-cartes ${cls}` }, ...l.map((c) => {
    const b = h("button", { type: "button", class: "card or-carte", "data-t": c.id, ...(c.dire ? { "data-say": c.dire } : {}), "aria-label": Maj(c.nom), html: c.html });
    b.addEventListener("click", () => choisir(c.id, b));
    return b;
  }));
}
const images = (ids: readonly string[]) => ids.map((id) => ({ id, nom: INSTRUMENT[id].nom, html: instrumentHTML(id) }));
const poser = (view: View, boite: HTMLElement, ...els: Node[]) => etat.poser(view, { cartes: cartesDe(boite) }, h("div", { class: "or-jeu" }, ...els));
/** Un instrument sur la scène. `toucher` : ce qu'on entend en le touchant (vide : toute la question, quand son son est la réponse ;
 *  `question` : ce texte la pose déjà). `sien` : les sons qui viennent de lui (des notes montent alors). */
const surScene = (x: Instrument, view: View, o: { toucher?: string; question?: boolean; label?: string; sien?: (son: string) => boolean } = {}) =>
  kiosque({ instrument: x.id, label: o.label ?? `${Maj(x.nom)}, sur la scène du kiosque`, sien: o.sien, toucher: () => view.reecouter?.((o.toucher ?? joue(x.id)) || undefined, o.question) });

function rendre(item: OrchestreItem, view: View) {
  const x = INSTRUMENT[item.cible];
  switch (item.kind) {
    case "nommer": case "intrus": {
      const f = item.kind === "intrus" ? FAMILLES[familleDesAutres(item)] : null;
      const boite = cartes(item.choix.length > 3 ? "or-quatre" : "or-grandes", images(item.choix), (id, b) => {
        if (id === item.cible) view.answer(true, b); else etat.rater(view, b, `${ph.ca(INSTRUMENT[id])} ${f ? `${f.dit} ` : ""}${ph.encore}`, ph.ca(INSTRUMENT[id]));
      });
      poser(view, boite, boite); return;
    }
    case "ecouter": {
      // la réponse fausse se fait entendre, puis le son qu'on cherche : l'oreille compare
      const k = kiosque({ ferme: true, sien: (son) => son === x.id, label: "Un instrument joue derrière le rideau : l'écouter encore", toucher: () => view.reecouter?.(`${joue(x.id)} ${ph.quel}`, true) });
      const boite = cartes("", images(item.choix), (id, b) => {
        if (id === item.cible) { view.finJouee?.(k.ouvrir(id)); view.answer(true, b); } else etat.rater(view, b, `${ph.ca(INSTRUMENT[id])} ${joue(id)} ${ph.aTrouver} ${joue(item.cible)}`, ph.ca(INSTRUMENT[id]));
      });
      poser(view, boite, k.el, boite); return;
    }
    case "geste": {
      const boite = cartes("", item.choix.map((g) => ({ id: g, nom: GESTES[g as Geste].dit.replace(/\.$/, ""), html: imgHTML(`orchestre/geste-${g}`), dire: GESTES[g as Geste].dit })), (g, b) => {
        if (g === x.geste) view.answer(true, b); else etat.rater(view, b, `${ph.gesteNon[g as Geste]} ${ph.regardeInstrument}`, ph.gesteNon[g as Geste]);
      });
      poser(view, boite, surScene(x, view).el, boite); return;
    }
    case "qui-geste": {
      const boite = cartes("or-grandes", images(item.choix), (id, b) => {
        const y = INSTRUMENT[id];
        if (id === item.cible) view.answer(true, b); else etat.rater(view, b, `${ph.ca(y)} ${GESTES[y.geste!].dit} ${ph.encore}`, ph.ca(y));
      });
      // l'image du geste attend la première aide : elle ressemble souvent à la réponse
      poser(view, boite, h("div", { class: "or-geste", "aria-hidden": "true", html: imgHTML(`orchestre/geste-${x.geste}`) }), boite);
      boite.parentElement!.classList.add("or-colonne"); return;
    }
    case "dire": {
      const k = surScene(x, view, { label: "Un instrument, sur la scène du kiosque : quel est son nom ?" });
      const rang = reponsesDites(item.choix.map((id, i) => ({ id, dit: ph.bulle(INSTRUMENT[id]), image: `corps/bulle-${COULEURS_BULLES[i]}`, nom: `la bulle ${COULEURS_BULLES[i]}` })), ({ id }, b) => (id === item.cible ? view.answer(true, b) : etat.rater(view, b, `${ph.ca(INSTRUMENT[id])} ${ph.regardeBien}`, ph.ca(INSTRUMENT[id]))));
      poser(view, rang, k.el, h("div", { class: "or-dire" }, rang, ditToutSeul(item, view, k.el, "le nom") ?? "")); return;
    }
    case "quel-son": {
      // les boîtes jouent, pas l'instrument de la scène : pas de notes au-dessus de lui (son son se trahirait), avant qu'on l'ait trouvé
      let trouve = false;
      const rang = reponsesDites(item.choix.map((id, i) => ({ id, dit: joue(id), image: `orchestre/boite-${BOITES[i][0]}`, nom: BOITES[i][1] })), ({ id }, b) => {
        if (id === item.cible) { trouve = true; view.answer(true, b); } else etat.rater(view, b, `${ph.ca(INSTRUMENT[id])} ${ph.encore}`, ph.ca(INSTRUMENT[id]));
      });
      poser(view, rang, surScene(x, view, { toucher: "", sien: (son) => trouve && son === x.id }).el, rang); return;
    }
    case "comparer": {
      const rang = reponsesDites(item.choix.map((q, i) => ({ id: q, dit: joue(sonDe(x.id, q as Qualite)), image: `orchestre/boite-${BOITES[i][0]}`, nom: BOITES[i][1] })), ({ id }, b) => (id === item.qualite ? view.answer(true, b) : etat.rater(view, b, `${QUALITES[id as Qualite].dit} ${ph.ecouteEncore}`, QUALITES[id as Qualite].dit)));
      rang.classList.add("or-deux"); poser(view, rang, surScene(x, view, { toucher: "" }).el, rang); return;
    }
    case "son": {
      const boite = cartes("or-deux", item.choix.map((q) => ({ id: q, nom: QUALITES[q as Qualite].dit.replace(/\.$/, ""), html: `<span class="emo or-animal" aria-hidden="true">${QUALITES[q as Qualite].image}</span>`, dire: QUALITES[q as Qualite].dit })), (q, b) => {
        // le son de l'autre réponse, puis le sien : la différence s'entend
        if (q === item.qualite) view.answer(true, b); else etat.rater(view, b, `${QUALITES[q as Qualite].voici} ${joue(sonDe(x.id, q as Qualite))} ${ph.aTrouver} ${joue(sonDe(x.id, item.qualite!))}`, "");
      });
      poser(view, boite, surScene(x, view, { toucher: `${joue(sonDe(x.id, item.qualite!))} ${ph.est[coupleDe(item.qualite!)]}`, question: true }).el, boite); return;
    }
    default: {
      const boite = cartes("", (item.choix as FamilleDemandee[]).map((f) => ({ id: f, nom: FAMILLES[f].nom, html: `<span class="or-famille">${FAMILLES[f].exemples.filter((id) => id !== x.id).slice(0, 2).map((id) => instrumentHTML(id)).join("")}</span>`, dire: `${Maj(FAMILLES[f].nom)}.` })), (f, b) => {
        if (f === x.famille) view.answer(true, b); else etat.rater(view, b, `${FAMILLES[f as FamilleDemandee].dit} ${ph.regardeInstrument}`, FAMILLES[f as FamilleDemandee].dit);
      });
      poser(view, boite, surScene(x, view).el, boite);
    }
  }
}

/** Une réponse fausse encore possible : l'aide la fait entendre à côté du son cherché. */
const unAutre = (item: OrchestreItem, view: View): Instrument => {
  const reste = (etat.de(view)?.cartes?.() ?? []).filter((c) => c.dataset.t !== item.cible && c.style.pointerEvents !== "none");
  return INSTRUMENT[reste[0]?.dataset.t ?? item.choix.find((id) => id !== item.cible)!];
};
function aide(item: OrchestreItem, step: number, view: View): string {
  const x = INSTRUMENT[item.cible], cs = etat.de(view)?.cartes?.() ?? [], couple = item.qualite ? coupleDe(item.qualite) : "hauteur";
  const bon = item.kind === "geste" ? x.geste! : item.kind === "comparer" || item.kind === "son" ? item.qualite! : item.kind === "famille" ? x.famille : item.cible;
  // le dessin du geste paraît avec la première aide, quelle qu'elle soit (deux erreurs mènent droit à la deuxième)
  if (item.kind === "qui-geste") view.stage.querySelector(".or-geste")?.classList.add("vu");
  if (step <= 1) switch (item.kind) {
    // (jamais le nom d'une réponse proposée : « comme un très grand violon » ferait chercher le violon)
    case "nommer": case "dire": return decrire(x, item.choix);
    // comment on en joue : sa famille s'en déduit, son son s'imagine
    case "famille": case "quel-son": return commentJouer(x);
    case "ecouter": return `${ph.ecouteEncore} ${joue(x.id)} ${commentJouer(x)}`;
    case "geste": return `${ph.celuiCi} ${joue(x.id)}`;
    case "qui-geste": return GESTES[x.geste!].dit;
    case "intrus": return ph.chacun;
    default: return ph.explique[couple];
  }
  if (step === 2) switch (item.kind) {
    case "nommer": return `${ph.aCherche} ${joue(x.id)}`;
    case "dire": return `${ph.celuiCi} ${joue(x.id)}`;
    case "famille": return ph.regle;
    case "ecouter": { const y = unAutre(item, view); return `${ph.voici(y)} ${joue(y.id)} ${ph.aTrouver} ${joue(x.id)}`; }
    case "geste": return ph.yATil;
    case "qui-geste": return decrire(x, item.choix);
    case "intrus": return FAMILLES[familleDesAutres(item)].autres;
    case "son": return `${QUALITES[contraire(item.qualite!)].voici} ${joue(sonDe(x.id, contraire(item.qualite!)))} ${ph.aTrouver} ${joue(sonDe(x.id, item.qualite!))}`;
    // un des autres dit son nom : il en reste un de moins à chercher (les boîtes rejouent ensuite)
    case "quel-son": { const y = unAutre(item, view); return `${ph.ca(y)} ${joue(y.id)} ${ph.encore}`; }
    default: return `${QUALITES[item.qualite!].voici} ${joue(sonDe(x.id, item.qualite!))} ${ph.memeSon}`;
  }
  const bulles = item.kind === "dire", boites = item.kind === "quel-son", carte = item.kind === "geste" || item.kind === "famille";
  if (step === 3 && ecarter(cs, bon)) return bulles ? ph.bulleDeMoins : boites ? ph.sonDeMoins : carte ? ph.uneDeMoins : ph.unDeMoins;
  eclairer(cs, bon);
  return bulles ? ph.brilleBulle : carte || item.kind === "son" ? ph.brilleCarte : ph.brille;
}

const ASTUCES: Record<Couple, string> = {
  hauteur: "avec votre voix, faites l'ours (grave) et l'oiseau (aigu), puis échangez les rôles.",
  force: "avec votre voix, faites le lion (fort) et la souris (doux), puis échangez les rôles.",
  duree: "chantez une note, longue ou courte : à votre enfant de dire laquelle, puis de chanter à son tour.",
};
const GOMMETTES = {
  instruments: "Celle-ci, c'est pour les instruments que tu as retrouvés.",
  oreille: "Celle-ci, c'est pour les instruments que tu as reconnus les yeux fermés.",
  sons: "Celle-ci, c'est pour les sons que tu as bien écoutés.",
  familles: "Celle-ci, c'est pour les familles d'instruments.",
};
const SORTE: Record<Kind, keyof typeof GOMMETTES> = { nommer: "instruments", dire: "instruments", geste: "instruments", "qui-geste": "instruments", ecouter: "oreille", "quel-son": "oreille", comparer: "sons", son: "sons", famille: "familles", intrus: "familles" };

export const orchestre: ActivityModule<OrchestreItem> = {
  id: "orchestre", title: "L'orchestre de Kiki", court: "L'orchestre", domain: "atelier", island: "atelier", host: "kiki",
  maxLevel: 6, items: 5,
  skills: Object.values(S),
  card: `<svg viewBox="0 0 60 44" aria-hidden="true" style="display:block;width:1.3em;height:.95em"><path d="M8 18 L30 4 L52 18 Z" fill="#E2564A"/><path d="M20 18 L30 4 L40 18 Z" fill="#FFF4DC"/><path d="M12 18 V38 M48 18 V38" stroke="#B9834B" stroke-width="3"/><path d="M8 39 H52" stroke="#8E5A2C" stroke-width="4" stroke-linecap="round"/><path d="M27 34 V24 L36 22 V32" stroke="#8C6BE0" stroke-width="2.6" fill="none"/><ellipse cx="24.6" cy="34" rx="3.4" ry="2.6" fill="#8C6BE0"/><ellipse cx="33.6" cy="32" rx="3.4" ry="2.6" fill="#8C6BE0"/></svg>`,
  pitch: "L'orchestre de Kiki, pour écouter et reconnaître les instruments.",
  startLevel: () => 1,
  sorte: (it) => it.kind,
  identity: (it) => `${it.kind}:${it.cible}${it.qualite ? `:${it.qualite}` : ""}`,
  objets: (it) => [it.cible],

  generate(level, ctx) {
    const r = ctx.rng, x = r.next(), t: Tirage = { ctx, r, level }, un = (...rangs: Rang[]) => tirer(ctx, r, rangs.flatMap((k) => connus(ctx, k)));
    // Tests de bout en bout : __archipelTest.orchestre = [{ kind: "ecouter", cible: "violon" }].
    const voulu = (globalThis as { __archipelTest?: { orchestre?: Impose[] } }).__archipelTest?.orchestre?.shift();
    if (voulu) return impose(voulu, t);
    const jouable = (...rangs: Rang[]) => tirer(ctx, r, rangs.flatMap((k) => connus(ctx, k)).filter((y) => y.geste));
    const geste = (...rangs: Rang[]) => { const y = jouable(...rangs); return r.next() < 0.5 && !SUR_L_IMAGE_DU_GESTE.includes(y.id) ? gesteItem(y, t) : quiGesteItem(y, t); };
    const couple = (seul = false) => { const c = r.pick(Object.keys(COUPLES) as Couple[]), l = COUPLES[c]; return [INSTRUMENT[r.pick((seul ? l.seul : undefined) ?? l.avec)], r.pick(l.deux)] as const; };
    switch (level) {
      case 1: return x < 0.55 ? nommerItem(un(1), t) : ecouterItem(un(1), t);
      case 2: return x < 0.3 ? ecouterItem(un(1), t) : x < 0.67 ? nommerItem(un(2), t) : geste(1, 2);
      case 3: return x < 0.36 ? ecouterItem(un(2), t) : x < 0.5 ? direItem(un(1, 2), t) : x < 0.78 ? nommerItem(un(3), t) : geste(2, 3);
      case 4: return x < 0.36 ? ecouterItem(un(3), t) : x < 0.58 ? comparerItem(...couple(), t) : x < 0.76 ? sonItem(...couple(true), t) : x < 0.9 ? direItem(un(2, 3), t) : geste(2, 3);
      case 5: return x < 0.28 ? nommerItem(un(4), t) : x < 0.4 ? direItem(un(3, 4), t) : x < 0.7 ? ecouterItem(tirer(ctx, r, [...connus(ctx, 2), ...connus(ctx, 3)].filter((y) => piegesDe(y.id).length)), t, true) : x < 0.86 ? quelSonItem(un(2, 3), t) : sonItem(...couple(true), t);
      default: {
        if (x < 0.42) return ecouterItem(un(4), t, r.next() < 0.4);
        if (x < 0.6) return quelSonItem(un(4), t);
        const rangee = [...connus(ctx, 1), ...connus(ctx, 2), ...connus(ctx, 3)].filter((y) => y.classe), y = tirer(ctx, r, rangee);
        // l'intrus parle de « famille » : l'enfant a d'abord rangé des instruments, et entendu ce que c'est
        return x < 0.8 || !ctx.profile.skills?.[S.familles] ? familleItem(y, t) : intrusItem(y, r.pick(IDS_FAMILLES.filter((f) => f !== y.famille)), t);
      }
    }
  },

  render: rendre,
  hint: (item, step, view) => etat.aide(view, aide(item, step, view)),

  success(item) {
    const x = INSTRUMENT[item.cible];
    switch (item.kind) {
      case "geste": return `Oui ! ${GESTES[x.geste!].dit} ${joue(x.id)}`;
      case "comparer": case "son": return `Oui ! ${QUALITES[item.qualite!].dit}`;
      case "famille": return `Oui ! ${FAMILLES[x.famille as FamilleDemandee].dit}`;
      case "intrus": return `${ph.voila(x)} ${FAMILLES[familleDesAutres(item)].autres}`;
      default: return `${ph.voila(x)} ${joue(x.id)}`;
    }
  },
  // le rideau qui s'ouvre et l'instrument qui joue sont la fête
  feteDiscrete: () => true,

  ouverture(ctx, dire) {
    // le niveau joué : dans « Premiers pas », il s'arrête plus tôt que celui que l'enfant a pu gagner dans l'autre parcours
    const niveau = Math.min(ctx.profile.stairs?.orchestre?.level ?? 1, niveauMax(orchestre, ctx.profile)), max = RANG_DU_NIVEAU[Math.min(6, Math.max(1, niveau))];
    const l = aPresenter(ctx, max);
    return l.length ? parade(dire, l, retenir(ctx)) : null;
  },
  avant(item, ctx, dire) {
    const x = INSTRUMENT[item.cible];
    return x.rang > 1 && !dejaRencontre(ctx, x.id) && item.kind !== "comparer" && item.kind !== "son" ? rencontre(dire, x, retenir(ctx)) : null;
  },
  cloture: (ctx, dire) => concert(dire, musiciens(ctx)),

  sticker(summary) {
    const last = summary.last as OrchestreItem | null, sorte = SORTE[last?.kind ?? "nommer"], ref = last?.cible ?? "violon";
    return { kind: "orchestre", ref, reason: GOMMETTES[sorte], svg: orchestreStickerSVG(ref) };
  },

  tip(item) {
    switch (item.kind) {
      case "nommer": case "dire": return "demandez-lui de faire semblant d'en jouer, avec tout le corps.";
      case "geste": case "qui-geste": return "dans la cuisine, cherchez ensemble ce qu'on peut taper, secouer ou gratter pour faire de la musique.";
      case "ecouter": case "quel-son": return "fermez les yeux tous les deux pendant que l'instrument joue : on entend mieux.";
      case "comparer": case "son": return ASTUCES[coupleDe(item.qualite!)];
      default: return "pour chaque instrument, posez la même question : on souffle, on tape, ou il y a des cordes ?";
    }
  },
};

/** Les trois instruments à présenter au début d'une partie : jamais rencontrés, du plus connu au plus rare, aux sons bien
 *  différents. */
export function aPresenter(ctx: Ctx, max: Rang): Instrument[] {
  const l = INSTRUMENTS.filter((x) => x.rang <= max && (max === 1 || x.rang > 1) && !dejaRencontre(ctx, x.id)), out: Instrument[] = [];
  for (const x of l) if (out.length < 3 && x.rang === l[0].rang && !out.some((y) => y.timbre === x.timbre)) out.push(x);
  for (const x of l) if (out.length < 3 && !out.includes(x)) out.push(x);
  return out;
}
/** Six musiciens pour le concert : deux qui chantent la chanson au moins, et ceux que l'enfant vient de rencontrer d'abord. */
export function musiciens(ctx: Ctx): string[] {
  const ok = PARTIES.filter((p) => INSTRUMENT[p.id].rang === 1 || dejaRencontre(ctx, p.id)), o = ctx.objets ?? {};
  const tri = ctx.rng.shuffle([...ok]).sort((a, b) => (o[RENCONTRE + b.id] ?? 0) - (o[RENCONTRE + a.id] ?? 0)), chantent = tri.filter((p) => p.mesures === 8).slice(0, 3);
  return [...chantent, ...tri.filter((p) => p.mesures === 2)].slice(0, 6).map((p) => p.id);
}

/** La gommette : l'instrument, sur un rond. */
export function orchestreStickerSVG(ref = "violon"): string {
  const id = INSTRUMENT[ref] ? ref : "violon", src = /src="([^"]+)"/.exec(instrumentHTML(id))?.[1] ?? "";
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="28" fill="#EFE7FB"/><image href="${src}" x="13" y="13" width="44" height="44"/></svg>`;
}

// Toutes les phrases que l'activité peut dire (pour la voix naturelle) ; un son écrit dans une phrase n'est pas à enregistrer.
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, ...textes: string[]) => { for (const text of textes) if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `orchestre:${fam}`, text }); } };
  for (const x of INSTRUMENTS) {
    add("ou", ph.ou(x)); add("voila", ph.voila(x)); add("ca", ph.ca(x)); add("voici", ph.voici(x)); add("nom", ph.bulle(x)); add("fiche", x.fiche, x.aide ?? "");
  }
  for (const g of Object.values(GESTES)) add("geste", g.dit);
  add("geste", ...Object.values(ph.quelGeste), ...Object.values(ph.gesteNon));
  for (const q of Object.values(QUALITES)) add("son", q.dit, q.voici, q.lequel, `Oui ! ${q.dit}`);
  add("son", ph.deux, ...Object.values(ph.est), ...Object.values(ph.explique));
  for (const f of Object.values(FAMILLES)) add("famille", `${Maj(f.nom)}.`, f.dit, f.autres);
  add("consigne", ph.quel, ph.ecoute, ph.dire, ph.comment, ph.leSon, ph.famille, ph.intrus);
  add("aide", ph.encore, ph.regardeBien, ph.regardeInstrument, ph.ecouteEncore, ph.aCherche, ph.celuiCi, ph.yATil, ph.regle, ph.aTrouver, ph.memeSon, ph.chacun, ph.unDeMoins, ph.sonDeMoins, ph.uneDeMoins, ph.bulleDeMoins, ph.brille, ph.brilleCarte, ph.brilleBulle);
  add("scene", ...Object.values(PARADE), ...Object.values(CONCERT));
  add("gommette", ...Object.values(GOMMETTES));
  return out;
}
export { nouvel, presentation };

export const ORCHESTRE_CSS = ORCHESTRE_SCENE_CSS;
