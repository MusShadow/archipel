// Île des Mots — « J'écris avec Mona » (livraison 6, lot 1 ; d'abord sur l'île de l'Atelier avec Kiki, déplacée le
// 22 décembre, D36) : tracer les capitales au doigt (niveaux 1 à 3), une lettre en trois écritures (capitale, script,
// cursive), son prénom en capitales (niveau 4), puis la cursive : la famille de la boucle (niveau 5), les ronds et les
// ponts, puis des mots courts (niveau 6).
// Capitales : le sens des traits est montré, jamais compté ; cursive : le sens et l'ordre comptent (D26). Les lettres
// ne sont pas nommées par la voix (les sons viennent au lot 2) ; le prénom est seulement affiché, jamais dit.
import type { ActivityModule, Item, View } from "../host";
import type { Guide } from "../screens/planche";
import { sfx } from "../services";
import { cursiveSurPlanche, FAMILLES_CURSIVES } from "../cursive";
import { CAPITALES, glyphe, prenomEnCapitales, type Glyphe } from "../traces";
import { glow, h } from "../ui";
import { phrasesTrace, seanceDe, svgModele, tracer, zoneTrace } from "./trace_commun";

type Kind = "tracer" | "retrouver" | "prenom" | "cursive" | "mot";
export interface EcrireItem extends Item {
  kind: Kind;
  /** la lettre (capitale, ou minuscule pour la cursive), ou le mot */
  cible: string;
  guide?: Guide;
  demo?: boolean;
  /** retrouver : les lettres proposées (minuscules), et l'écriture cherchée */
  choix?: string[];
  ecriture?: "script" | "cursive";
  /** prénom : ses caractères à tracer (affichés seulement, jamais dits) et le texte affiché ; le jour de l'exercice */
  caracteres?: string[];
  texte?: string;
  jour?: string;
}

// Les capitales par niveau (Éduscol : les traits droits, les obliques, puis les ronds).
export const CAPITALES_NIVEAU: Record<number, string[]> = {
  1: ["I", "L", "T", "E", "F", "H"],
  2: ["V", "A", "N", "M", "W", "Z", "K", "X", "Y"],
  3: ["O", "C", "D", "P", "B", "R", "S", "G", "Q", "J", "U"],
};
const CURSIVE_NIVEAU: Record<number, string[]> = {
  5: [...FAMILLES_CURSIVES.boucle],
  6: [...FAMILLES_CURSIVES.ronds, ...FAMILLES_CURSIVES.ponts],
};
// Des mots courts, faits des lettres déjà tracées (boucle, ronds, ponts) et du é ; pas de mot qui monte et descend à
// la fois (tipi, lapin) : sa lettre serait trop petite pour le doigt.
export const MOTS_CURSIFS = ["lit", "nid", "bol", "ami", "une", "lune", "moto", "vélo", "bébé", "papa", "lion", "nuit", "midi", "dodo", "lama", "menu", "maman", "pomme", "école", "olive"];
// Lettres qui se ressemblent en script ou en cursive : un piège de temps en temps, à partir du niveau 3.
const PIEGES: Record<string, string[]> = {
  b: ["d", "p"], d: ["b", "q"], p: ["q", "b"], q: ["p", "d"], n: ["u", "m"], u: ["n", "v"], m: ["n", "w"], w: ["m", "v"],
  i: ["l", "j"], l: ["i", "t"], h: ["n", "b"], f: ["t"], t: ["f", "l"], a: ["o", "d"], o: ["a", "c"], c: ["e", "o"], e: ["c", "o"],
  v: ["u", "w"], g: ["q", "y"], y: ["v", "g"], j: ["i", "g"], k: ["h", "x"], x: ["k", "z"], z: ["s", "x"], s: ["z", "c"], r: ["n", "v"],
};

export const PHRASES_ECRIRE = {
  capitale: "Trace cette lettre capitale avec ton doigt. Commence au point vert.",
  capitaleSeule: "Trace cette lettre capitale avec ton doigt.",
  retrouverScript: "Voici une lettre capitale. Touche la même lettre, écrite en petit.",
  retrouverCursive: "Voici une lettre, en capitale et en petit. Touche la même, en lettres attachées.",
  prenom: "Écris ton prénom en capitales, lettre après lettre.",
  cursive: "Trace cette lettre attachée, en partant du point vert.",
  cursiveSeule: "Trace cette lettre attachée, sans lever le doigt.",
  mot: (m: string) => `Écris le mot ${m}, en lettres attachées.`,
};
const BRAVO_CAPITALE = ["Bravo, c'est une belle lettre !", "Très belle lettre !", "Bravo, tu l'as bien tracée !"];

function jourDe(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
const base = (level: number) => ({ level, guess: 0 });
function tracerItem(c: string, level: number, guide: Guide, demo: boolean): EcrireItem {
  const niveau = Number(Object.entries(CAPITALES_NIVEAU).find(([, l]) => l.includes(c))?.[0] ?? 3);
  return { ...base(level), kind: "tracer", cible: c, guide, demo, form: "manipulation", skill: "ECRIT.CAPITALES", difficulty: -0.7 + (niveau - 1) * 0.35 + (guide === "fort" ? 0 : 0.3), prompt: guide === "fort" ? PHRASES_ECRIRE.capitale : PHRASES_ECRIRE.capitaleSeule };
}
function retrouverItem(c: string, level: number, pool: string[], r: { next(): number; shuffle<T>(a: readonly T[]): T[] }): EcrireItem {
  const cursive = level >= 5;
  const min = c.toLowerCase();
  const autres = pool.map((x) => x.toLowerCase()).filter((x) => x !== min);
  const piege = level >= 3 && r.next() < 0.45 ? (PIEGES[min] ?? []).filter((x) => !cursive || autres.includes(x)) : [];
  const distracteurs = Array.from(new Set([...r.shuffle(piege).slice(0, 1), ...r.shuffle(autres)])).slice(0, 2);
  return {
    ...base(level), kind: "retrouver", cible: c.toUpperCase(), choix: r.shuffle([min, ...distracteurs]), ecriture: cursive ? "cursive" : "script",
    form: "symbole", guess: 1 / 3, skill: "ECRIT.CORRESPONDANCE", difficulty: cursive ? 0.9 : piege.length ? 0.6 : 0.3,
    prompt: cursive ? PHRASES_ECRIRE.retrouverCursive : PHRASES_ECRIRE.retrouverScript,
  };
}
function cursiveItem(c: string, level: number, guide: Guide, demo: boolean): EcrireItem {
  const famille = (Object.entries(FAMILLES_CURSIVES).find(([, l]) => (l as readonly string[]).includes(c))?.[0]) ?? "reste";
  const d = { boucle: 1, ronds: 1.2, ponts: 1.3, reste: 1.5 }[famille] ?? 1.2;
  return { ...base(level), kind: "cursive", cible: c, guide, demo, form: "manipulation", skill: "ECRIT.CURSIVE", difficulty: d + (guide === "fort" ? 0 : 0.2), prompt: guide === "fort" ? PHRASES_ECRIRE.cursive : PHRASES_ECRIRE.cursiveSeule };
}
function prenomItem(p: { texte: string; caracteres: string[] }, level: number, now: number): EcrireItem {
  return { ...base(level), kind: "prenom", cible: "prenom", caracteres: p.caracteres, texte: p.texte, jour: jourDe(now), guide: "leger", form: "manipulation", skill: "ECRIT.PRENOM", difficulty: 0.4 + Math.min(10, p.caracteres.length) * 0.05, prompt: PHRASES_ECRIRE.prenom };
}
function motItem(m: string, level: number): EcrireItem {
  return { ...base(level), kind: "mot", cible: m, guide: "fort", demo: true, form: "manipulation", skill: "ECRIT.MOT", difficulty: 1.3 + [...m].length * 0.08, prompt: PHRASES_ECRIRE.mot(m) };
}

// ---------- Ce que voit l'enfant ----------
const glypheDe = (item: EcrireItem): Glyphe | null => (item.kind === "cursive" || item.kind === "mot" ? cursiveSurPlanche(item.cible) : glyphe(item.cible));
/** Une lettre cursive, dessinée à l'encre (les choix de « retrouver », la gommette) : autour de la lettre, sans marge. */
export function svgCursive(c: string, o: { trait?: number; couleur?: string } = {}): string {
  const g = cursiveSurPlanche(c);
  if (!g) return "";
  return svgModele(g, { trait: o.trait ?? 5, couleur: o.couleur, cadre: "10 10 80 80" });
}
function modeleRetrouver(item: EcrireItem): HTMLElement {
  const capitale = h("span", { class: "ec-capitale", html: svgModele(glyphe(item.cible)!, { trait: 8 }) });
  const el = h("div", { class: "card ec-modele", role: "img", "aria-label": "La lettre à retrouver" }, capitale);
  if (item.ecriture === "cursive") el.appendChild(h("span", { class: "ec-script reading" }, item.cible.toLowerCase()));
  return el;
}
function rendreRetrouver(item: EcrireItem, view: View) {
  view.stage.appendChild(modeleRetrouver(item));
  const row = h("div", { class: "choices ec-choix" });
  for (const c of item.choix!) {
    const b = h("button", { type: "button", class: `card ec-lettre${item.ecriture === "cursive" ? " ec-attachee" : " reading"}`, "data-t": c, "aria-label": item.ecriture === "cursive" ? `La lettre ${c}, en lettres attachées` : `La lettre ${c}` });
    if (item.ecriture === "cursive") b.innerHTML = svgCursive(c); else b.textContent = c;
    b.addEventListener("click", () => view.answer(c === item.cible.toLowerCase(), b, c === item.cible.toLowerCase() ? undefined : "Ce n'est pas la même lettre. Regarde bien sa forme."));
    row.appendChild(b);
  }
  view.stage.appendChild(row);
}
// Le prénom : la bande affiche tout le prénom, la lettre à tracer brille ; la planche montre une lettre à la fois.
function rendrePrenom(item: EcrireItem, view: View) {
  const cars = item.caracteres!;
  const bande = h("div", { class: "ec-bande", "aria-hidden": "true" });
  const cases: HTMLElement[] = [];
  for (const c of [...item.texte!]) {
    if (c === " ") { bande.appendChild(h("span", { class: "ec-espace" })); continue; }
    const k = h("span", { class: "ec-case", html: svgModele(glyphe(c)!, { trait: 9, cadre: "-2 -4 104 106" }) });
    cases.push(k); bande.appendChild(k);
  }
  const zone = zoneTrace();
  view.stage.appendChild(bande);
  view.stage.appendChild(zone);
  let i = 0;
  const marquer = () => cases.forEach((k, j) => { k.classList.toggle("fait", j < i); k.classList.toggle("courant", j === i); });
  marquer();
  const s = tracer(view, zone, glyphe(cars[0])!, {
    hote: "Mona", guide: item.guide ?? "leger", demo: false, label: "La lettre de ton prénom à tracer avec le doigt",
    reussite: () => {
      i++;
      marquer();
      if (i >= cars.length) { view.answer(true, bande); return; }
      sfx.hop();
      s.suivant(glyphe(cars[i])!);
    },
  });
}

export const ecrire: ActivityModule<EcrireItem> = {
  id: "ecrire", title: "J'écris avec Mona", domain: "lecture", island: "mots", host: "mona",
  maxLevel: 6, items: 5,
  skills: ["ECRIT.CAPITALES", "ECRIT.CORRESPONDANCE", "ECRIT.PRENOM", "ECRIT.CURSIVE", "ECRIT.MOT"],
  card: `<span style="display:block;width:1.1em;height:1.1em">${svgModele(glyphe("A")!, { trait: 10 })}</span>`,
  pitch: "J'écris avec Mona, pour apprendre à tracer les lettres.",
  startLevel: () => 1,
  // le prénom revient une fois par jour (son identité porte le jour, jamais le prénom)
  identity: (it) => (it.kind === "prenom" ? `prenom:${it.jour}` : `${it.kind}:${it.cible}${it.ecriture ? `:${it.ecriture}` : ""}`),

  generate(level, ctx) {
    const r = ctx.rng;
    // Tests de bout en bout : les prochains exercices, imposés (__archipelTest.ecrire = [{ kind: "cursive", cible: "e" }]).
    const voulu = (globalThis as { __archipelTest?: { ecrire?: { kind: Kind; cible: string }[] } }).__archipelTest?.ecrire?.shift();
    if (voulu) {
      if (voulu.kind === "tracer") return tracerItem(voulu.cible, level, "fort", true);
      if (voulu.kind === "cursive") return cursiveItem(voulu.cible, level, "fort", true);
      if (voulu.kind === "mot") return motItem(voulu.cible, level);
      if (voulu.kind === "retrouver") return retrouverItem(voulu.cible, level, level >= 5 ? [...CURSIVE_NIVEAU[5], ...CURSIVE_NIVEAU[6]] : CAPITALES, r);
      const p = prenomEnCapitales(ctx.profile.name ?? "");
      if (p) return prenomItem(p, level, ctx.now);
    }
    if (level <= 3) {
      const nouvelles = CAPITALES_NIVEAU[level];
      const avant = Object.entries(CAPITALES_NIVEAU).filter(([k]) => Number(k) < level).flatMap(([, l]) => l);
      const x = level === 1 ? 0 : r.next();
      if (x < 0.62) return tracerItem(r.pick(nouvelles), level, "fort", true);
      if (x < 0.77 && avant.length) return tracerItem(r.pick(avant), level, "leger", false);
      return retrouverItem(r.pick([...avant, ...nouvelles]), level, [...avant, ...nouvelles], r);
    }
    if (level === 4) {
      const p = prenomEnCapitales(ctx.profile.name ?? "");
      if (p && p.caracteres.length <= 14 && r.next() < 0.45) return prenomItem(p, level, ctx.now);
      return r.next() < 0.5 ? tracerItem(r.pick(CAPITALES), level, "leger", false) : retrouverItem(r.pick(CAPITALES), level, CAPITALES, r);
    }
    if (level === 5) {
      const lettres = CURSIVE_NIVEAU[5];
      return r.next() < 0.75 ? cursiveItem(r.pick(lettres), level, "fort", true) : retrouverItem(r.pick(lettres), level, lettres, r);
    }
    const x = r.next();
    if (x < 0.45) {
      // les ronds et les ponts d'abord ; la boucle en révision
      return r.next() < 0.75 ? cursiveItem(r.pick(CURSIVE_NIVEAU[6]), level, "fort", true) : cursiveItem(r.pick(CURSIVE_NIVEAU[5]), level, "leger", false);
    }
    if (x < 0.8) return motItem(r.pick(MOTS_CURSIFS), level);
    const lettres = [...CURSIVE_NIVEAU[5], ...CURSIVE_NIVEAU[6]];
    return retrouverItem(r.pick(lettres), level, lettres, r);
  },

  render(item, view) {
    if (item.kind === "retrouver") return rendreRetrouver(item, view);
    if (item.kind === "prenom") return rendrePrenom(item, view);
    const g = glypheDe(item);
    if (!g) return;
    const zone = zoneTrace();
    if (g.cadre) { zone.classList.add("tr-mot"); zone.style.setProperty("--forme", String(g.cadre.l / g.cadre.h)); }
    view.stage.appendChild(zone);
    const label = item.kind === "mot" ? `Le mot ${item.cible}, à écrire avec le doigt` : item.kind === "cursive" ? "La lettre attachée, à tracer avec le doigt" : "La lettre capitale, à tracer avec le doigt";
    tracer(view, zone, g, { hote: "Mona", guide: item.guide ?? "fort", demo: !!item.demo, label });
  },

  hint(item, step, view) {
    if (item.kind !== "retrouver") return seanceDe(view.stage)?.aide(step) ?? item.prompt;
    if (step === 1) return item.prompt;
    if (step === 2) return "Regarde bien : en petit, la lettre ressemble parfois à la grande, et parfois pas du tout.";
    const cartes = Array.from(view.stage.querySelectorAll<HTMLElement>("[data-t]"));
    const bonne = item.cible.toLowerCase();
    if (step === 3) {
      const faux = cartes.find((c) => c.dataset.t !== bonne && c.style.opacity !== "0.25");
      if (faux) { faux.style.opacity = "0.25"; faux.style.pointerEvents = "none"; }
      return "Ce n'est pas celle-là. Regarde celles qui restent.";
    }
    const c = cartes.find((x) => x.dataset.t === bonne);
    if (c) glow(c);
    return "C'est celle qui brille.";
  },

  success(item) {
    if (item.kind === "tracer") return BRAVO_CAPITALE[item.cible.charCodeAt(0) % BRAVO_CAPITALE.length];
    if (item.kind === "retrouver") return "Oui, c'est la même lettre !";
    if (item.kind === "prenom") return "Bravo, tu as écrit ton prénom !";
    if (item.kind === "cursive") return "Bravo, tu as tracé une lettre attachée !";
    return `Bravo, tu as écrit le mot ${item.cible} !`;
  },

  sticker(summary) {
    const last = summary.last as EcrireItem | null;
    const ref = !last ? "A" : last.kind === "cursive" ? `c:${last.cible}` : last.kind === "mot" ? `c:${[...last.cible][0]}` : last.kind === "prenom" ? "prenom" : last.cible.toUpperCase();
    const reason = last?.kind === "prenom" ? "Celle-ci, c'est parce que tu as écrit ton prénom tout seul."
      : last?.kind === "cursive" || last?.kind === "mot" ? "Celle-ci, c'est pour tes belles lettres attachées."
        : "Celle-ci, c'est pour les belles lettres que tu as tracées.";
    return { kind: "lettre", ref, reason, svg: lettreStickerSVG(ref) };
  },

  tip(item) {
    if (item.kind === "tracer") return "tracez la lettre ensemble dans l'air, en grand, en disant le geste : « je descends, je reviens en haut… ».";
    if (item.kind === "retrouver") return "cherchez la même lettre écrite de deux façons autour de vous : une boîte de céréales, un livre, une affiche.";
    if (item.kind === "prenom") return "faites-lui écrire son prénom sur ses dessins, en capitales : c'est sa signature !";
    if (item.kind === "cursive") return "en lettres attachées, on ne lève pas le doigt pendant la lettre : faites-la glisser ensemble dans un plateau de sable ou de farine.";
    return "écrivez le mot ensemble sur une feuille, puis faites-le lire : c'est lui qui vient de l'écrire !";
  },
};

/** La gommette : la lettre (capitale, ou attachée : « c:e »), ou une étiquette de prénom, sur une pastille. */
export function lettreStickerSVG(ref?: string): string {
  const fond = `<circle cx="37" cy="38" r="33" fill="#E6DAC4"/><circle cx="35" cy="35" r="33" fill="#fff" stroke="#E4D9C5" stroke-width="1.5"/><circle cx="35" cy="35" r="27" fill="#FCE3C8"/>`;
  let dessin = "";
  if (ref?.startsWith("c:")) {
    const g = cursiveSurPlanche(ref.slice(2));
    if (g) dessin = `<g transform="translate(9 9) scale(.52)" fill="none" stroke="#273043" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${g.prims.map((p) => (p.t === "path" ? `<path d="${p.d}"/>` : p.t === "dot" ? `<circle cx="${p.x}" cy="${p.y}" r="2.5" fill="#273043"/>` : "")).join("")}</g>`;
  } else if (ref === "prenom") {
    // une étiquette avec deux traits d'écriture : le prénom lui-même n'est jamais gardé dans la gommette
    dessin = `<rect x="17" y="24" width="36" height="22" rx="5" fill="#fff" stroke="#273043" stroke-width="2.4"/><path d="M23 31 h20 M23 38 h14" stroke="#B86E00" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="29" r="2.2" fill="#273043"/>`;
  } else {
    const g = glyphe(ref && CAPITALES.includes(ref) ? ref : "A")!;
    dessin = `<g transform="translate(15 15) scale(.4)" fill="none" stroke="#273043" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${g.prims.map((p) => (p.t === "path" ? `<path d="${p.d}"/>` : "")).join("")}</g>`;
  }
  return `<svg viewBox="0 0 72 72" aria-hidden="true" style="display:block;width:100%;height:100%">${fond}${dessin}</svg>`;
}

// Toutes les phrases que l'activité peut dire (pour la voix naturelle).
export function voiceLines(): { fam: string; text: string }[] {
  const vu = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string | null | undefined) => { if (text && !vu.has(text)) { vu.add(text); out.push({ fam: `ecrire:${fam}`, text }); } };
  for (const t of Object.values(PHRASES_ECRIRE)) if (typeof t === "string") add("consigne", t);
  for (const m of MOTS_CURSIFS) { add("consigne", PHRASES_ECRIRE.mot(m)); add("reussite", ecrire.success!(motItem(m, 6))); }
  for (const t of BRAVO_CAPITALE) add("reussite", t);
  for (const k of ["retrouver", "prenom", "cursive"] as const) add("reussite", ecrire.success!({ kind: k, cible: "a" } as EcrireItem));
  const vue = { stage: { querySelector: () => null, querySelectorAll: () => [] } } as unknown as View;
  for (const s of [2, 3, 4]) add("indice", ecrire.hint({ kind: "retrouver", cible: "A", prompt: "" } as unknown as EcrireItem, s, vue));
  add("erreur", "Ce n'est pas la même lettre. Regarde bien sa forme.");
  for (const t of phrasesTrace("Mona")) add("trace", t);
  return out;
}

export const ECRIRE_CSS = `
.ec-modele{flex:none;cursor:default;gap:max(8px,calc(var(--u) * 16));padding:max(8px,calc(var(--u) * 14)) max(14px,calc(var(--u) * 26))}
.ec-modele .ec-capitale{display:block;width:max(84px,calc(var(--u) * 150));aspect-ratio:1}
.ec-modele .ec-script{font-size:max(64px,calc(var(--u) * 120));line-height:1;color:#273043}
.ec-choix .ec-lettre{width:max(96px,calc(var(--u) * 150));aspect-ratio:1;font-size:max(60px,calc(var(--u) * 104));line-height:1;color:#273043;padding:0}
.ec-choix .ec-attachee svg{width:86%;height:86%}
.ec-bande{flex:none;display:flex;flex-wrap:wrap;justify-content:center;gap:max(4px,calc(var(--u) * 8));max-width:100%}
.ec-case{display:block;width:max(36px,calc(var(--u) * 58));aspect-ratio:1;border-radius:max(8px,calc(var(--u) * 12));background:#fff;border:max(2px,calc(var(--u) * 3)) solid var(--line);color:#273043;padding:3%;box-sizing:border-box}
.ec-case.courant{border-color:#B86E00;box-shadow:0 0 0 max(2px,calc(var(--u) * 4)) rgba(184,110,0,.28)}
.ec-case.fait svg path{stroke:#B86E00}
.ec-case.fait svg circle{fill:#B86E00}
.ec-espace{display:block;width:max(14px,calc(var(--u) * 22))}
`;
