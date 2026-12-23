// « Le calendrier de Nova » (livraison 6, lot 4) : ce que l'enfant voit et touche.
//   ciel, image, saison, wagon, page : les cartes (un moment, une action, une saison, un jour, un mois) ;
//   train : la semaine, une locomotive et sept wagons ; annee : les douze mois, aux couleurs des saisons ;
//   roueDesSaisons : la roue de l'année, et le grand arbre qui change avec elle ;
//   pageDuMois : la vraie page du mois, ses cases à toucher ;
//   trainDesJours, arbreDesSaisons : les scènes du début et de la fin d'une partie (rien n'est noté).
// Tout ce qui se fait au doigt se fait aussi avec un bouton (clavier, VoiceOver, petits doigts).
import { ACTION, IDS_JOURS, IDS_MOIS, IDS_SAISONS, JOUR, MOIS, MOMENT, REPAS, SAISON, UN_MOIS, deMois, jourDu, type PageMois, type SaisonId } from "../calendrier";
import { activable } from "../design/marionnette";
import { calqueSVG, imgHTML } from "../design/dessins";
import { Doigt, mainPosee } from "../doigt";
import { ecart } from "../espace";
import type { ScenePartie } from "../host";
import { imageImagier } from "../imagier";
import { urlImage } from "../images";
import { emoji } from "../lexique";
import { sfx } from "../services";
import { nombreDit } from "../temps";
import { glow, h, icon } from "../ui";
import { Maj, marquer, versDessin } from "./corps_scene";
import { FLECHES, angleDe, boutonFleche, glisser, scene, type SceneEspace } from "./espace_scene";

const r1 = (n: number) => Math.round(n * 10) / 10;
export const dessin = (image: string) => (image.includes("/") ? imgHTML(image) : emoji(image));

// ---------- Les cartes ----------
export type Groupe = "actions" | "repas" | "moments" | "saisons" | "jours" | "mois";
/** Le nom de chaque chose, avec son article : « le goûter », « midi », « l'hiver », « mardi », « mars ». */
export const nomDe = (g: Groupe, id: string): string => (g === "repas" ? REPAS[id] : g === "moments" ? MOMENT[id].nom : g === "saisons" ? SAISON[id].nom : id);
/** Ce que dit une carte quand Nova lit les réponses. */
export const ditDe = (g: Groupe, id: string): string => (g === "actions" ? ACTION[id].dit : `${Maj(nomDe(g, id))}.`);
const wagonSVG = (id: string, nu = false) => `${calqueSVG(nu ? "temps/wagon" : `temps/wagon-${id}`, 0, 0, 1)}<text class="ca-plaque" x="100" y="137">${id}</text>`;
const wagon = (id: string, nu = false) => `<svg class="ca-svg" viewBox="0 0 200 190" aria-hidden="true">${wagonSVG(id, nu)}</svg>`;
const page = (id: string, nu = false) => {
  const m = UN_MOIS[id], s = m.saison ?? "";
  return `<span class="ca-page ca-${s || saisonDebut(id)}${nu ? " nu" : ""}"><span class="ca-titre">${id}</span>${nu ? "" : `<span class="ca-dessin">${dessin(m.image)}</span>`}</span>`;
};
/** La couleur d'un mois qui change de saison : celle qui commence (mars : le printemps). */
const saisonDebut = (id: string): SaisonId => ({ mars: "printemps", juin: "ete", septembre: "automne", décembre: "hiver" } as Record<string, SaisonId>)[id];
/** nu : sans l'image qui donnerait la réponse (la planète du jour, la fête du mois). */
export function htmlDe(g: Groupe, id: string, nu = false): string {
  switch (g) {
    case "actions": case "repas": return emoji(ACTION[id].image);
    case "moments": return imgHTML(`temps/ciel-${id}`);
    case "saisons": return imgHTML(`temps/saison-${id}`);
    case "jours": return wagon(id, nu);
    case "mois": return page(id, nu);
  }
}
/** Une carte à choisir. */
export function carte(g: Groupe, id: string, choisir: (id: string, b: HTMLElement) => void, nu = false): HTMLElement {
  const b = h("button", { type: "button", class: `card pickcard ca-carte ca-de-${g}`, "data-t": id, "data-say": ditDe(g, id), "aria-label": ditDe(g, id).replace(/\.$/, ""), html: htmlDe(g, id, nu) });
  b.addEventListener("click", () => choisir(id, b));
  return b;
}

// ---------- Le train de la semaine ----------
export interface Train extends SceneEspace { remplir: (id: string) => void }
/** La locomotive et ses sept wagons, lundi en premier. bande : tout d'un seul rang, au-dessus des réponses (en portrait,
 *  deux rangs). manque : ce wagon est vide, avec un point d'interrogation. aujourdhui : une étoile et un cadre d'or sur le
 *  wagon du jour. toucher : chaque wagon est un bouton. */
export function train(o: { bande?: boolean; manque?: string; aujourdhui?: string; toucher?: (id: string, b: SVGGElement) => void } = {}): Train {
  let plein = false;
  const s = scene("train", "Le train de la semaine : sept wagons, lundi en premier", (portrait) => {
    const vue = o.bande ? (portrait ? ([760, 340] as const) : ([1100, 184] as const)) : portrait ? ([760, 940] as const) : ([1100, 560] as const);
    // la place de chaque wagon : [x, y], et l'échelle ; la locomotive devant lundi
    const rangs = o.bande ? (portrait ? { k: 0.76, y: [16, 180], x: 170, n: 3, l: 152 } : { k: 0.655, y: [36], x: 164, n: 7, l: 133 }) : portrait ? { k: 1.06, y: [90, 370, 650], x: 262, n: 2, l: 224 } : { k: 1.02, y: [54, 300], x: 268, n: 3, l: 212 };
    const places = IDS_JOURS.map((id, i) => {
      const r = i < rangs.n ? 0 : 1 + Math.floor((i - rangs.n) / (rangs.n + 1)), c = i < rangs.n ? i : (i - rangs.n) % (rangs.n + 1);
      return { id, x: r === 0 ? rangs.x + c * rangs.l : (portrait && !o.bande ? 40 : o.bande ? 74 : 118) + c * rangs.l, y: rangs.y[r] };
    });
    const k = rangs.k, rail = rangs.y.map((y) => `<path class="ca-rail" d="M0 ${r1(y + 183 * k)}H${vue[0]}"/>`).join("");
    const ciel = o.bande ? "" : `<rect width="${vue[0]}" height="${vue[1]}" fill="#DDEBFA"/>${rangs.y.map((y) => `<rect y="${r1(y + 176 * k)}" width="${vue[0]}" height="${r1(34 * k)}" fill="#C9DDA6"/>`).join("")}`;
    const fond = o.bande ? `<rect width="${vue[0]}" height="${vue[1]}" fill="#EAF1FB"/>` : ciel;
    return {
      vue,
      decor: `${fond}${rail}<g transform="translate(${r1(rangs.x - 214 * k)} ${r1(rangs.y[0] - 14 * k)}) scale(${k})">${calqueSVG("temps/loco", 0, 0, 1)}</g>`,
      dessus: places.map((p) => `<g class="ca-wagon" data-jour="${p.id}" transform="translate(${r1(p.x)} ${r1(p.y)}) scale(${k})">${p.id === o.manque && !plein ? `<rect class="ca-vide" x="12" y="18" width="176" height="136" rx="22"/><text class="ca-point" x="100" y="116">?</text>` : wagonSVG(p.id)}${p.id === o.aujourdhui ? `<rect class="ca-du-jour" x="3" y="1" width="194" height="186" rx="26"/>` : ""}</g>`).join(""),
      apres: (svg) => {
        if (!o.toucher) return;
        for (const p of places) {
          svg.insertAdjacentHTML("beforeend", `<g class="ca-touche mc-touche-jour" data-jour="${p.id}" role="button" aria-label="${Maj(p.id)}"><rect class="ca-prise" x="${r1(p.x + 4 * k)}" y="${r1(p.y + 6 * k)}" width="${r1(192 * k)}" height="${r1(176 * k)}" rx="${r1(20 * k)}"/></g>`);
          const g = svg.lastElementChild as SVGGElement;
          activable(g);
          g.addEventListener("click", () => o.toucher!(p.id, g));
        }
      },
    };
  }, { tourne: !!o.toucher }) as Train;
  s.el.classList.remove("es-mobile");
  if (o.bande) s.el.classList.add("ca-bande");
  s.boutons = (id) => Array.from(s.el.querySelectorAll<SVGGElement>(`.ca-touche[data-jour="${id}"]`));
  s.remplir = (id) => { plein = true; const g = s.el.querySelector(`.ca-wagon[data-jour="${id}"]`); if (g) { g.innerHTML = wagonSVG(id); g.classList.add("arrive"); } };
  return s;
}

// ---------- Juste après, juste avant ----------
/** Ce d'où l'on part, une flèche, une case vide : « juste après » se lit de gauche à droite, « juste avant » aussi. */
export function deuxCases(g: Groupe, depuis: string, sens: "apres" | "avant"): HTMLElement & { remplir?: (id: string) => void } {
  const vide = h("span", { class: `ca-depart ca-de-${g} ca-trou` }, "?");
  const la = h("span", { class: `ca-depart ca-de-${g}`, html: htmlDe(g, depuis) });
  const fleche = h("span", { class: "ca-vers", html: `<svg viewBox="0 0 80 40" aria-hidden="true"><path d="M6 20H66M50 5L68 20L50 35"/></svg>` });
  const el = h("div", { class: "ca-deux", role: "img", "aria-label": sens === "apres" ? `${Maj(nomDe(g, depuis))}, puis une case vide` : `Une case vide, puis ${nomDe(g, depuis)}` }, ...(sens === "apres" ? [la, fleche, vide] : [vide, fleche, la])) as HTMLElement & { remplir?: (id: string) => void };
  el.remplir = (id) => { vide.classList.remove("ca-trou"); vide.classList.add("trouve"); vide.innerHTML = htmlDe(g, id); };
  return el;
}

// ---------- Les douze mois ----------
/** Les douze mois de l'année, aux couleurs des saisons ; manque : une case à trouver. */
export function annee(manque?: string): HTMLElement & { remplir?: () => void } {
  const el = h("div", { class: "ca-annee", role: "img", "aria-label": "Les douze mois de l'année, dans l'ordre ; un mois manque" },
    ...IDS_MOIS.map((id) => h("span", { class: `ca-case ca-${UN_MOIS[id].saison ?? saisonDebut(id)}${id === manque ? " manque" : ""}` }, id === manque ? "?" : id))) as HTMLElement & { remplir?: () => void };
  el.remplir = () => { const c = el.querySelector(".manque"); if (c && manque) { c.classList.remove("manque"); c.classList.add("trouve"); c.textContent = manque; } };
  return el;
}

// ---------- La roue de l'année ----------
const VUE = (portrait: boolean) => (portrait ? ([760, 940] as const) : ([1100, 560] as const));
/** Le grand arbre dans chaque saison, l'un sur l'autre : une seule se voit, ou deux qui se fondent. */
function arbresSVG(portrait: boolean, cx: number): string {
  const [W, H] = VUE(portrait), k = portrait ? 1.2 : 1, bas = portrait ? 640 : 512;
  return IDS_SAISONS.map((s) => `<g class="ca-etat" data-saison="${s}" opacity="0"><rect width="${W}" height="${H}" fill="url(#ca-ciel-${s})"/>${calqueSVG(`temps/sol-${s}`, (W - 1100) / 2, bas - 92, 1)}${calqueSVG(`temps/arbre-${s}`, cx - 260 * k, bas - 484 * k, k)}</g>`).join("");
}
const CIELS: Record<SaisonId, [string, string]> = { hiver: ["#C9D8EA", "#EEF4FA"], printemps: ["#BFE0F5", "#F3F9EE"], ete: ["#8CCBF0", "#E4F5FB"], automne: ["#E9D6B8", "#FBF1DF"] };
const defsCiels = `<defs>${IDS_SAISONS.map((s) => `<linearGradient id="ca-ciel-${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CIELS[s][0]}"/><stop offset="1" stop-color="${CIELS[s][1]}"/></linearGradient>`).join("")}</defs>`;
/** Le grand arbre tout seul, sur le ciel de sa saison : le modèle d'une question, sans rien qui donne la réponse. */
export const arbreSeul = (s: SaisonId) => `<svg class="ca-svg" viewBox="0 0 520 500" aria-hidden="true"><defs><linearGradient id="ca-seul-${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CIELS[s][0]}"/><stop offset="1" stop-color="${CIELS[s][1]}"/></linearGradient></defs><rect width="520" height="500" rx="40" fill="url(#ca-seul-${s})"/>${calqueSVG(`temps/arbre-${s}`, 26, 24, 0.9)}</svg>`;
/** Montre l'arbre à la position p de l'année (0 : l'hiver, 1 : le printemps…) ; entre deux, les deux se mélangent. */
function poserSaison(svg: Element, p: number) {
  const x = ((p % 4) + 4) % 4, i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f);
  svg.querySelectorAll<SVGElement>(".ca-etat").forEach((g) => {
    const j = IDS_SAISONS.indexOf(g.dataset.saison as SaisonId);
    // celle du dessous reste pleine, celle du dessus apparaît : le tronc, le même partout, ne pâlit jamais
    g.setAttribute("opacity", j === i ? "1" : j === (i + 1) % 4 && t > 0.004 ? String(Math.round(t * 1000) / 1000) : "0");
    if (j === (i + 1) % 4 && g.parentNode?.lastElementChild !== g) g.parentNode!.appendChild(g);
  });
}
const PICTO: Record<SaisonId, string> = { hiver: "❄", printemps: "🌸", ete: "☀", automne: "🍂" };

export interface Roue extends SceneEspace { saison: () => SaisonId; tourner: (pas: number) => Promise<void>; figer: () => void }
/** La roue de l'année : quatre quartiers, une flèche en haut. L'enfant la fait tourner ; le grand arbre change avec elle.
 *  leve : elle s'est posée sur une saison ; appui : le doigt n'a fait que la toucher, ou il touche à côté d'elle. */
export function roueDesSaisons(depart: SaisonId, o: { leve: (s: SaisonId) => void; appui: () => void }): Roue {
  // attente : les appuis sur les flèches pendant qu'elle tourne encore ; tour : le mouvement en cours (un doigt l'arrête)
  let p = IDS_SAISONS.indexOf(depart), but = p, bloque = false, fige = false, tenu = false, attente = 0, tour = 0, vue: () => void = () => {};
  const s = scene("saisons", "Le grand arbre, et la roue des quatre saisons", (portrait) => {
    const [cx, cy, R] = portrait ? [380, 800, 122] : [872, 292, 176];
    const quart = (i: number) => {
      const a = (d: number): [number, number] => [R * Math.sin((d * Math.PI) / 180), -R * Math.cos((d * Math.PI) / 180)], [x1, y1] = a(-45 - i * 90), [x2, y2] = a(45 - i * 90);
      return `<path class="ca-quart ca-q-${IDS_SAISONS[i]}" d="M0 0L${r1(x1)} ${r1(y1)}A${R} ${R} 0 0 1 ${r1(x2)} ${r1(y2)}Z"/>`;
    };
    const [px, py] = [0, -R * 0.62];
    return {
      vue: VUE(portrait),
      decor: `${defsCiels}<g class="ca-etats">${arbresSVG(portrait, portrait ? 380 : 390)}</g><g transform="translate(${cx} ${cy})"><circle class="ca-jante" r="${R + 15}"/><g class="ca-roue">${[0, 1, 2, 3].map(quart).join("")}${IDS_SAISONS.map((id, i) => `<g transform="rotate(${-i * 90}) translate(${px} ${r1(py)})">${pictoSVG(PICTO[id], R * 0.5)}</g>`).join("")}</g><circle class="ca-moyeu" r="${r1(R * 0.13)}"/><path class="ca-fleche" d="M-19 ${-R - 30}H19L0 ${-R + 8}Z"/></g>`,
      apres: (svg) => {
        const roue = svg.querySelector<SVGElement>(".ca-roue")!, vers = versDessin(svg);
        vue = () => { roue.setAttribute("transform", `rotate(${r1(p * 90)})`); poserSaison(svg, p); };
        // l'iPad a tourné pendant que le doigt la tenait : elle se pose
        if (!bloque) p = Math.round(p);
        vue();
        if (tenu) { tenu = false; void aller(p); }
        // reprise : elle tournait encore quand le doigt s'est posé dessus, et voici où elle allait
        let a0 = 0, total = 0, reprise: number | null = null;
        const dessus = (q: readonly [number, number]) => Math.hypot(q[0] - cx, q[1] - cy) < R + 45;
        svg.addEventListener("pointerdown", (e) => { if (!fige && !tenu && !dessus(vers(e))) o.appui(); });
        new Doigt(svg, {
          vers, actif: (e) => !fige && dessus(vers(e)), pas: 1,
          preferer: (q, _i, t, quand) => dessus(q) && mainPosee(t, quand),
          debut: (t) => { reprise = bloque ? but + attente : null; if (bloque) { tour++; bloque = false; attente = 0; } tenu = true; a0 = angleDe(t.pts[0][0], t.pts[0][1], cx, cy); total = 0; svg.classList.add("es-tenu"); },
          point: (_t, _a, b) => {
            if (Math.hypot(b[0] - cx, b[1] - cy) < R * 0.2) return;
            const a = angleDe(b[0], b[1], cx, cy), d = ecart(a0, a); a0 = a; total += d; p += d / 90; vue();
          },
          fin: () => {
            tenu = false; svg.classList.remove("es-tenu");
            if (Math.abs(total) >= 10) { void aller(Math.round(p)); return; }
            if (reprise !== null) { void aller(reprise); return; } // le doigt l'a arrêtée : elle finit son chemin, et compte
            p = Math.round(p); vue(); o.appui();
          },
        });
        const [xg, xd, y] = portrait ? [150, 610, 838] : [640, 1034, 494];
        boutonFleche(svg, xg, y, FLECHES.gauche, "Tourner vers la saison d'avant", () => pousser(-1));
        boutonFleche(svg, xd, y, FLECHES.droite, "Tourner vers la saison d'après", () => pousser(1));
      },
    };
  }, { tourne: true }) as Roue;
  const saison = () => IDS_SAISONS[((Math.round(p) % 4) + 4) % 4];
  const pousser = (k: number) => { if (fige) return; attente += k; if (!bloque) void aller(Math.round(p)); };
  async function aller(a: number) {
    const moi = ++tour;
    bloque = true;
    for (;;) {
      a += attente; attente = 0; but = a;
      await glisser(p, but, 260 + Math.min(2, Math.abs(but - p)) * 560, (v) => { p = v; vue(); }, () => s.el.isConnected && moi === tour);
      if (moi !== tour) return; // un doigt l'a reprise
      p = but; vue();
      if (!attente || !s.el.isConnected) break;
    }
    bloque = false;
    if (s.el.isConnected && !fige) o.leve(saison());
  }
  s.saison = saison;
  s.tourner = (pas) => { attente += pas; return aller(Math.round(p)); };
  s.figer = () => { fige = true; };
  return s;
}
/** Un emoji de l'imagier dans un SVG, son milieu en (0, 0). */
function pictoSVG(e: string, taille: number): string {
  const im = imageImagier(e), t = r1(taille);
  return im ? `<image href="${urlImage(im.fichier)}" x="${r1(-taille / 2)}" y="${r1(-taille / 2)}" width="${t}" height="${t}"/>` : `<text font-size="${t}" text-anchor="middle" y="${r1(taille * 0.35)}">${e}</text>`;
}

// ---------- La page du mois ----------
export interface Page { el: HTMLElement; cases: () => HTMLElement[]; montrer: (n: number, cls?: string) => void }
/** La vraie page du mois : sept colonnes, lundi en premier. toucher : les cases sont des boutons. */
export function pageDuMois(p: PageMois, o: { toucher?: (n: number, b: HTMLElement) => void; vise?: number } = {}): Page {
  const mois = MOIS[p.mois], cases: HTMLElement[] = [];
  const grille = h("div", { class: "ca-grille", role: o.toucher ? "group" : "img", "aria-label": `Le mois ${deMois(mois.id)}, jour par jour` },
    ...IDS_JOURS.map((j) => h("span", { class: "ca-jour", "data-jour": j }, j)),
    ...Array.from({ length: p.premier }, () => h("span", { class: "ca-rien", "aria-hidden": "true" })),
    ...Array.from({ length: p.jours }, (_, i) => {
      const n = i + 1, fin = jourDu(p, n) === "samedi" || jourDu(p, n) === "dimanche";
      const c = h(o.toucher ? "button" : "span", { ...(o.toucher ? { type: "button", "aria-label": n === 1 ? "Le premier" : `Le ${nombreDit(n)}` } : {}), class: `ca-date${fin ? " fin" : ""}${n === o.vise ? " vise" : ""}`, "data-date": String(n) }, String(n));
      if (o.toucher) c.addEventListener("click", () => o.toucher!(n, c));
      cases.push(c);
      return c;
    }));
  const rangs = Math.ceil((p.premier + p.jours) / 7);
  const el = h("div", { class: `ca-mois ca-${mois.saison ?? saisonDebut(mois.id)} r${rangs}` },
    h("div", { class: "ca-entete" }, h("span", { class: "ca-entete-dessin", html: dessin(mois.image) }), h("span", { class: "ca-entete-nom" }, mois.id)), grille);
  return { el, cases: () => cases, montrer: (n, cls = "vise") => cases[n - 1]?.classList.add(cls) };
}

// ---------- Avant la première question sur les jours : le train passe ----------
export const TRAIN = {
  texte: "Voici le train de la semaine. Touche les wagons : chacun dit son jour.",
  premiere: "Touche un wagon.",
  encore: "Touche un autre wagon.",
  fin: "Bravo ! Sept wagons, sept jours. Et après dimanche, la semaine recommence.",
};
export function trainDesJours(dire: (t: string) => Promise<void>): ScenePartie {
  const vus = new Set<string>();
  let finir: () => void = () => {}, fini = false;
  const fin = new Promise<void>((r) => { finir = () => { fini = true; r(); }; });
  const voir = (id: string, b?: SVGGElement) => {
    if (fini) return;
    sfx.tap();
    if (b) marquer(b);
    s.boutons(id).forEach((x) => glow(x, false));
    vus.add(id);
    const complet = vus.size === IDS_JOURS.length;
    void dire(JOUR[id].pourquoi).then(async () => { if (complet && !fini && s.el.isConnected) { fini = true; await dire(TRAIN.fin); finir(); } });
  };
  const s = train({ toucher: (id, b) => voir(id, b) });
  const bouton = h("button", { type: "button", class: "round ok es-suite", "aria-label": "J'ai fini de regarder le train", html: icon("check", "#fff", 3) });
  bouton.addEventListener("click", () => { sfx.tap(); finir(); });
  return {
    nom: "train-des-jours", el: h("div", { class: "es-cadre es-visite" }, s.el, bouton), fin, texte: TRAIN.texte,
    astuce: "dites les jours avec lui, dans l'ordre, en touchant les wagons.",
    indice(etape) {
      const id = IDS_JOURS.find((x) => !vus.has(x));
      if (!id) { finir(); return ""; }
      if (etape >= 4) { voir(id); return ""; }
      s.boutons(id).forEach((b) => glow(b));
      return vus.size ? TRAIN.encore : TRAIN.premiere;
    },
  };
}

// ---------- À la fin d'une partie : le grand arbre ----------
export const ARBRE = {
  texte: "Voici le grand arbre de Nova. Touche-le : une saison passe.",
  encore: "Touche encore le grand arbre.",
  passe: (s: SaisonId) => `${Maj(SAISON[s].nom)} : ${SAISON[s].arbre}.`,
  fin: "Et voilà, une année est passée !",
};
const ATTENTE = 12000;
/** Quatre appuis, quatre saisons : l'arbre fleurit, verdit, roussit, se dénude, à partir de la saison du jour. Rien n'est
 *  noté ; sans un geste, la scène continue toute seule. */
export function arbreDesSaisons(depart: SaisonId, dire: (t: string) => Promise<void>, recouverte: (el: Element) => boolean, attente = ATTENTE): ScenePartie {
  const i0 = IDS_SAISONS.indexOf(depart);
  let p = i0, bloque = false, minuteur: ReturnType<typeof setTimeout> | undefined, finir: () => void = () => {};
  const fin = new Promise<void>((r) => { finir = r; });
  const s = scene("arbre", "Le grand arbre de Nova", (portrait) => {
    const vue = VUE(portrait), k = portrait ? 1.2 : 1, cx = vue[0] / 2, bas = portrait ? 640 : 512;
    return {
      vue, decor: `${defsCiels}<g class="ca-etats">${arbresSVG(portrait, cx)}</g>`,
      apres: (svg) => {
        poserSaison(svg, p);
        svg.insertAdjacentHTML("beforeend", `<g class="ca-touche ca-arbre" role="button" aria-label="Le grand arbre"><rect class="ca-prise" x="${r1(cx - 236 * k)}" y="${r1(bas - 470 * k)}" width="${r1(472 * k)}" height="${r1(470 * k)}" rx="60"/></g>`);
        const g = svg.lastElementChild as SVGGElement;
        activable(g);
        g.addEventListener("click", () => void passer());
      },
    };
  }, { tourne: true });
  s.el.classList.remove("es-mobile");
  const bouton = () => s.el.querySelector<SVGGElement>(".ca-arbre")!;
  const attendre = () => {
    clearTimeout(minuteur);
    minuteur = setTimeout(() => { if (!s.el.isConnected || p >= i0 + 4) return; if (recouverte(s.el)) { attendre(); return; } if (bouton().classList.contains("glow")) void passer(); else { glow(bouton()); void dire(ARBRE.encore); attendre(); } }, attente);
  };
  async function passer() {
    if (bloque || p >= i0 + 4) return;
    bloque = true; clearTimeout(minuteur); glow(bouton(), false);
    sfx.hop();
    const a = Math.round(p) + 1;
    await glisser(p, a, 700, (v) => { p = v; const svg = s.el.querySelector(".es-svg"); if (svg) poserSaison(svg, v); }, () => s.el.isConnected);
    p = a;
    if (!s.el.isConnected) return;
    const dit = dire(ARBRE.passe(IDS_SAISONS[a % 4]));
    if (a < i0 + 4) { bloque = false; attendre(); return; }
    await dit;
    if (s.el.isConnected) await dire(ARBRE.fin);
    finir();
  }
  attendre();
  return {
    nom: "arbre-des-saisons", el: h("div", { class: "es-cadre" }, s.el), fin, texte: ARBRE.texte,
    astuce: "regardez un arbre près de chez vous, et retournez le voir à chaque saison.",
    indice(etape) {
      if (etape >= 4) { void passer(); return ""; }
      if (etape >= 2) glow(bouton());
      return ARBRE.encore;
    },
  };
}

export const CALENDRIER_SCENE_CSS = `
.ca-svg{display:block;width:100%;height:100%;pointer-events:none}
.ca-plaque{font:400 34px Andika,'Avenir Next',ui-rounded,system-ui,sans-serif;fill:#273043;text-anchor:middle}
.ca-point{font:800 92px var(--police-titre);fill:#7A5200;text-anchor:middle}
.ca-vide{fill:rgba(255,253,248,.85);stroke:#B87300;stroke-width:6;stroke-dasharray:3 15;stroke-linecap:round}
.ca-du-jour{fill:none;stroke:#C27A00;stroke-width:9}
.ca-deux{flex:none;display:flex;align-items:center;justify-content:center;gap:max(12px,calc(var(--u) * 26))}
.ca-depart{box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-radius:max(12px,calc(var(--u) * 20))}
.ca-depart.ca-de-actions,.ca-depart.ca-de-repas{width:max(130px,calc(var(--u) * 190));height:max(130px,calc(var(--u) * 190));font-size:max(100px,calc(var(--u) * 150));background:rgba(255,253,248,.7)}
.ca-depart.ca-de-moments{width:max(160px,calc(var(--u) * 252))}
.ca-depart.ca-de-saisons{width:max(140px,calc(var(--u) * 214))}
.ca-depart.ca-de-jours{width:max(140px,calc(var(--u) * 216))}
.ca-depart.ca-de-mois{width:max(130px,calc(var(--u) * 196));padding:0}
.ca-depart.ca-de-mois .ca-titre{font-size:max(19px,calc(var(--u) * 32))}
.ca-depart.ca-de-mois .ca-dessin{font-size:max(52px,calc(var(--u) * 88))}
.ca-depart img{display:block;width:100%;height:100%;object-fit:contain;border-radius:inherit}
.ca-trou{border:max(3px,calc(var(--u) * 5)) dashed #B87300;background:#FFFDF8;color:#7A5200;font:800 max(50px,calc(var(--u) * 84))/1 var(--police-titre)!important}
.ca-vers{flex:none;width:max(44px,calc(var(--u) * 74))}
.ca-vers svg{display:block;width:100%}
.ca-vers path{fill:none;stroke:#8A5A00;stroke-width:8;stroke-linecap:round;stroke-linejoin:round}
.ca-rail{fill:none;stroke:#8A7A66;stroke-width:5;stroke-linecap:round}
.ca-bande{flex:none;width:100%}
.ca-touche{cursor:pointer;-webkit-tap-highlight-color:transparent}
.ca-prise{fill:transparent;stroke:transparent;stroke-width:7}
.ca-touche:focus{outline:none}
.ca-touche:focus-visible .ca-prise{stroke:#12737B}
.ca-touche.glow{animation:none}
.ca-touche.glow .ca-prise{stroke:#C27A00;stroke-width:9;animation:mc-luit 1.6s ease-in-out infinite alternate}
.ca-touche.mc-touche .ca-prise{stroke:#12737B}
.ca-wagon.arrive{animation:ca-arrive .4s ease-out}
@keyframes ca-arrive{from{opacity:.2}to{opacity:1}}
.ca-colonne{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:max(10px,calc(var(--u) * 20))}
.ca-cote{flex-direction:row}
.ca-modele{flex:none;display:block;width:max(190px,calc(var(--u) * 300));aspect-ratio:4/3}
.ca-modele img,.ca-carte img{display:block;width:100%;height:100%;object-fit:contain}
.ca-modele.ca-emoji{width:auto;aspect-ratio:auto;font-size:max(150px,calc(var(--u) * 220));line-height:1}
.ca-modele>img{border-radius:max(14px,calc(var(--u) * 24))}
.ca-modele.ca-emoji img{border-radius:0}
.ca-carte{padding:max(6px,calc(var(--u) * 10))}
.ca-de-actions,.ca-de-repas{width:max(150px,calc(var(--u) * 244));height:max(140px,calc(var(--u) * 220))}
.ca-de-moments{width:max(180px,calc(var(--u) * 312));height:auto;aspect-ratio:4/3}
.ca-de-saisons{width:max(170px,calc(var(--u) * 256));height:auto;aspect-ratio:320/300}
.ca-de-moments img,.ca-de-saisons img{border-radius:max(10px,calc(var(--u) * 16))}
.ca-de-jours{width:max(180px,calc(var(--u) * 290));height:auto;aspect-ratio:200/190}
.ca-de-mois{width:max(170px,calc(var(--u) * 260));height:auto;aspect-ratio:220/230;padding:max(5px,calc(var(--u) * 8))}
.ca-page{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column-reverse;border-radius:max(10px,calc(var(--u) * 16));background:#FFFDF8;overflow:hidden;border:2px solid #D9CBB0}
.ca-titre{flex:none;display:flex;align-items:center;justify-content:center;height:34%;background:var(--ca-c);color:#273043;font:400 max(24px,calc(var(--u) * 41))/1 Andika,'Avenir Next',ui-rounded,system-ui,sans-serif}
.ca-page.nu{justify-content:center}
.ca-page.nu .ca-titre{height:100%}
.ca-dessin{flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center;padding:6%;font-size:max(70px,calc(var(--u) * 122))}
.ca-dessin img{max-width:100%;max-height:100%}
.ca-hiver{--ca-c:#CFE0F5}.ca-printemps{--ca-c:#D8EDC2}.ca-ete{--ca-c:#FFE59A}.ca-automne{--ca-c:#F9CFA0}
.ca-annee{flex:none;width:min(100%,calc(var(--u) * 1080));display:grid;grid-template-columns:repeat(6,1fr);gap:max(6px,calc(var(--u) * 9))}
.ca-case{display:flex;align-items:center;justify-content:center;min-height:max(50px,calc(var(--u) * 72));border-radius:max(10px,calc(var(--u) * 16));background:var(--ca-c);color:#273043;font:400 max(19px,calc(var(--u) * 29))/1 Andika,'Avenir Next',ui-rounded,system-ui,sans-serif}
.ca-case.manque{background:#FFFDF8;border:max(3px,calc(var(--u) * 4)) dashed #B87300;color:#7A5200;font:800 max(30px,calc(var(--u) * 46))/1 var(--police-titre);box-sizing:border-box}
.ca-case.trouve{outline:max(3px,calc(var(--u) * 4)) solid #1F7A52}
.ca-jante{fill:#FFF8EC;stroke:#E2CBA6;stroke-width:4}
.ca-quart{stroke:#FFFDF8;stroke-width:5}
.ca-q-hiver{fill:#CFE0F5}.ca-q-printemps{fill:#CDE8B0}.ca-q-ete{fill:#FFDD7D}.ca-q-automne{fill:#F6BE84}
.ca-moyeu{fill:#B98A4E;stroke:#FFF8EC;stroke-width:4}
.ca-fleche{fill:#C27A00;stroke:#FFF8EC;stroke-width:5;stroke-linejoin:round}
.ca-mois{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:stretch;justify-content:center;gap:max(10px,calc(var(--u) * 20))}
.ca-entete{flex:none;align-self:center;padding:max(18px,calc(var(--u) * 34)) 0;width:max(130px,calc(var(--u) * 200));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:max(8px,calc(var(--u) * 14));border-radius:max(16px,calc(var(--u) * 26));background:var(--ca-c)}
.ca-entete-dessin{font-size:max(78px,calc(var(--u) * 128));line-height:1;width:1em;height:1em}
.ca-entete-dessin img{display:block;width:100%;height:100%;object-fit:contain}
.ca-entete-nom{font:400 max(25px,calc(var(--u) * 38))/1 Andika,'Avenir Next',ui-rounded,system-ui,sans-serif;color:#273043}
.ca-grille{flex:0 1 auto;display:grid;grid-template-columns:repeat(7,max(78px,calc(var(--u) * 108)));grid-auto-rows:max(78px,calc(var(--u) * 82));grid-template-rows:max(24px,calc(var(--u) * 34));gap:max(3px,calc(var(--u) * 5));align-content:center}
.ca-mois.r6 .ca-grille{grid-auto-rows:78px;gap:2px max(3px,calc(var(--u) * 5))}
.ca-jour{display:flex;align-items:center;justify-content:center;border-radius:8px;background:var(--ca-c);color:#273043;font:400 max(15px,calc(var(--u) * 20))/1 Andika,'Avenir Next',ui-rounded,system-ui,sans-serif}
.ca-jour.vise{outline:max(3px,calc(var(--u) * 4)) solid #C27A00}
.ca-date{box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:0;border-radius:max(10px,calc(var(--u) * 14));border:2px solid #E2D6BF;background:#FFFDF8;color:#273043;font:800 max(26px,calc(var(--u) * 38))/1 var(--police-titre)}
.ca-date.fin{background:#F3EEE2}
.ca-date.vise{border:max(4px,calc(var(--u) * 5)) solid #C27A00;background:#FFF3D6}
.ca-date.bon{border-color:#1F7A52;background:#DDF2E6}
.ca-date.glow{border-color:#C27A00}
.ca-lecture .ca-grille{grid-template-columns:repeat(7,max(60px,calc(var(--u) * 94)));grid-auto-rows:max(52px,calc(var(--u) * 76))}
.ca-lecture .ca-mois.r6 .ca-grille{grid-auto-rows:max(46px,calc(var(--u) * 62))}
.ca-lecture .ca-entete{display:none}
.ca-lecture .ca-jour{font-size:max(13px,calc(var(--u) * 19))}
.ca-lecture .ca-date{font-size:max(22px,calc(var(--u) * 32))}
.ca-lecture .ca-mois{flex:0 1 auto;width:auto}
.ca-lecture .choices{flex-direction:column;width:auto}
.ca-lecture .ca-de-jours{width:max(130px,calc(var(--u) * 186))}
.es-journee .es-case,.es-repas .es-case{width:max(110px,calc(var(--u) * 168));aspect-ratio:1;font-size:max(82px,calc(var(--u) * 126))}
.es-journee .es-carte,.es-repas .es-carte{width:max(130px,calc(var(--u) * 206));height:max(130px,calc(var(--u) * 206));font-size:max(92px,calc(var(--u) * 146));display:flex;align-items:center;justify-content:center}
.es-saisons .es-case,.es-moments5 .es-case{width:max(120px,calc(var(--u) * 196));aspect-ratio:320/300;overflow:hidden}
.es-moments5 .es-case,.es-moments5 .es-carte{aspect-ratio:4/3!important}
.es-saisons .es-carte,.es-moments5 .es-carte{width:max(140px,calc(var(--u) * 230));height:auto;aspect-ratio:320/300;padding:max(5px,calc(var(--u) * 8))}
.es-moments5 .es-case{width:max(100px,calc(var(--u) * 168))}.es-moments5 .es-carte{width:max(120px,calc(var(--u) * 200))}
.es-jours .es-case{width:max(130px,calc(var(--u) * 200));aspect-ratio:200/190}
.es-jours .es-carte{width:max(140px,calc(var(--u) * 226));height:auto;aspect-ratio:200/190;padding:max(4px,calc(var(--u) * 8))}
.es-mois .es-case{width:max(124px,calc(var(--u) * 190));aspect-ratio:220/230}
.es-mois .es-carte{width:max(136px,calc(var(--u) * 208));height:auto;aspect-ratio:220/230;padding:max(4px,calc(var(--u) * 7))}
.es-mois .ca-titre{font-size:max(19px,calc(var(--u) * 31))}
.es-mois .ca-dessin{font-size:max(54px,calc(var(--u) * 92))}
@media (orientation:portrait){
.ca-colonne .choices{max-width:max(520px,calc(var(--u) * 780))}
.ca-modele{width:max(280px,calc(var(--u) * 400))}
.ca-modele.ca-emoji{width:auto;font-size:max(210px,calc(var(--u) * 290))}
.ca-de-actions,.ca-de-repas{width:max(180px,calc(var(--u) * 228));height:max(180px,calc(var(--u) * 228))}
.ca-de-moments{width:max(230px,calc(var(--u) * 340))}
.ca-de-saisons{width:max(220px,calc(var(--u) * 310))}
.ca-de-jours{width:max(210px,calc(var(--u) * 300))}
.ca-de-mois{width:max(200px,calc(var(--u) * 250))}
.ca-annee{grid-template-columns:repeat(4,1fr);width:min(100%,calc(var(--u) * 760))}
.ca-mois{flex-direction:column;align-items:center}
.ca-entete{flex-direction:row;width:auto;align-self:stretch;padding:0;height:max(80px,calc(var(--u) * 112));margin:0 max(10px,calc(var(--u) * 14))}
.ca-entete-dessin{font-size:max(60px,calc(var(--u) * 88))}
.ca-grille,.ca-mois.r6 .ca-grille{grid-template-columns:repeat(7,max(78px,calc(var(--u) * 104)));grid-auto-rows:max(78px,calc(var(--u) * 92));gap:max(3px,calc(var(--u) * 5))}
.ca-jour{font-size:max(15px,calc(var(--u) * 19))}
.ca-cote{flex-direction:column}
.ca-lecture .choices{flex-direction:row}
.ca-lecture .ca-grille,.ca-lecture .ca-mois.r6 .ca-grille{grid-template-columns:repeat(7,max(70px,calc(var(--u) * 96)));grid-auto-rows:max(56px,calc(var(--u) * 74))}
.ca-lecture .ca-de-jours{width:max(180px,calc(var(--u) * 240))}
.es-journee .es-case,.es-repas .es-case{width:max(120px,calc(var(--u) * 168))}
.es-journee .es-carte,.es-repas .es-carte{width:max(190px,calc(var(--u) * 260));height:max(190px,calc(var(--u) * 260));font-size:max(136px,calc(var(--u) * 184))}
.es-journee .es-cartes,.es-repas .es-cartes,.es-saisons .es-cartes,.es-jours .es-cartes,.es-mois .es-cartes{max-width:max(460px,calc(var(--u) * 640))}
.es-saisons .es-case,.es-jours .es-case,.es-mois .es-case{width:max(130px,calc(var(--u) * 176))}
.es-saisons .es-carte,.es-jours .es-carte,.es-mois .es-carte{width:max(200px,calc(var(--u) * 280))}
.es-moments5 .es-case{width:max(96px,calc(var(--u) * 140))}.es-moments5 .es-carte{width:max(170px,calc(var(--u) * 236))}
}
@media (prefers-reduced-motion:reduce){.ca-touche.glow .ca-prise,.ca-wagon.arrive{animation:none}}
`;
