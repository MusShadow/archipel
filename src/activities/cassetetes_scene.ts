// Ce que l'enfant voit dans les casse-têtes de Rico (livraison 6, lot 6) :
//   etagere : une planche et ses places, du plus petit au plus grand ;
//   balance : le fléau penche du côté le plus lourd, les plateaux restent à plat ;
//   grille, tour, indices, suspects : les grilles, la tour à trois étages, les fiches d'indices, les photos des cousins ;
//   essaiBalance, regleGrille, coffre : les scènes (rien n'est noté).
import { BRAS_BALANCE, CADRE_BALANCE, CHOSE, COUSINS, JOUET, Maj, PESE, PLATEAU_BALANCE, TRAITS_ANIMAUX, TRAITS_COUSINS, ditTour, imageDeGrille, penche, type Grille, type Indice, type IndiceTour } from "../cassetetes";
import { calque, imgHTML } from "../design/dessins";
import { mouvementReduit } from "../design/marionnette";
import type { ScenePartie } from "../host";
import { imageImagier } from "../imagier";
import { imgImagier } from "../lexique";
import { sfx } from "../services";
import { glow, h, icon, sleep } from "../ui";
import { recouverte } from "./corps_scene";
import { poseur, voler } from "./poser";
import { aide, partie, pause, type Etape } from "./scenes_communes";

const pc = (n: number) => `${Math.round(n * 10000) / 100}%`;
/** Une image de l'atelier (« cassetetes/cube ») ou de l'imagier (un emoji). */
export function dessin(image: string, cls = ""): string {
  if (image.includes("/")) return imgHTML(image, cls);
  const im = imageImagier(image);
  return im ? imgImagier(im.fichier).replace("<img ", `<img class="${cls}" `) : "";
}
/** Une petite vague : chacun saute à son tour, une fois. */
export function vague(els: readonly HTMLElement[]): Promise<void> {
  if (mouvementReduit()) return Promise.resolve();
  els.forEach((e, i) => e.animate?.([{ transform: "none" }, { transform: "translateY(-14%) scale(1.05)" }, { transform: "none" }], { duration: 360, delay: 90 * i, easing: "ease-out" }));
  return sleep(360 + 90 * els.length);
}

// ---------- L'étagère ----------
export interface ARanger { id: string; html: string; nom: string; /** hauteur, de 0 à 1 */ taille: number }
export interface Etagere { el: HTMLElement; pieces: () => HTMLElement[]; places: () => HTMLElement[]; rangees: () => HTMLElement[]; poser: (id: string, place: number) => Promise<void> }
/** Les pièces à ranger, en bas ; en haut, les places. `sens` : le coin de bois sous l'étagère montre où va le petit, où va le grand. */
export function etagere(o: { pieces: readonly ARanger[]; sens: "monte" | "descend"; label: string }): Etagere {
  const n = o.pieces.length, debout = (x: ARanger) => `<span class="ct-debout" style="--t:${x.taille}">${x.html}</span>`;
  const places = o.pieces.map((_, i) => h("span", { class: "ct-place", "data-place": String(i) }));
  const pieces = o.pieces.map((x) => h("button", { type: "button", class: "ct-piece ct-a-ranger", "data-t": x.id, "aria-label": x.nom, html: debout(x) }));
  const planche = () => h("div", { class: "ct-planche", "aria-hidden": "true", html: imgHTML("cassetetes/etagere") });
  const el = h("div", { class: `ct-ranger n${n}` },
    h("div", { class: "ct-haut", role: "group", "aria-label": o.label }, h("div", { class: "ct-rang" }, ...places), planche(), h("div", { class: `ct-coin ct-${o.sens}`, "aria-hidden": "true" })),
    h("div", { class: "ct-bas" }, h("div", { class: "ct-rang" }, ...pieces), planche()));
  return {
    el, pieces: () => pieces.filter((p) => !p.classList.contains("ct-partie")), places: () => places.filter((p) => !p.classList.contains("ct-pleine")),
    rangees: () => places.filter((p) => p.classList.contains("ct-pleine")).map((p) => p.firstElementChild as HTMLElement),
    async poser(id, place) {
      const x = o.pieces.find((p) => p.id === id)!, b = pieces.find((p) => p.dataset.t === id)!, l = places[place];
      // (la place est prise tout de suite : une autre pièce peut partir pendant que celle-ci vole)
      l.classList.add("ct-pleine"); b.classList.add("ct-partie"); b.setAttribute("aria-hidden", "true"); b.tabIndex = -1;
      await voler(b, l, b.innerHTML);
      l.innerHTML = debout(x); l.setAttribute("role", "img"); l.setAttribute("aria-label", x.nom);
    },
  };
}

// ---------- La balance ----------
export interface SurPlateau { id: string; html: string; nom: string; /** sa taille à l'œil : 1, comme une pomme */ taille?: number }
export interface Balance {
  el: HTMLElement;
  /** le bouton d'une chose posée */
  chose: (id: string) => HTMLElement | null;
  /** pose des choses sur un plateau (0 : à gauche), à la place de ce qu'il portait */
  mettre: (cote: 0 | 1, choses: readonly SurPlateau[]) => void;
  /** va vers cet angle, en se balançant un peu ; tout de suite, avec « Réduire les animations » */
  pencher: (angle: number, tout?: boolean) => Promise<void>;
  plateau: (cote: 0 | 1) => HTMLElement;
}
const [LB, HB] = CADRE_BALANCE;
const COTE_CHOSE = 150; // la place d'une chose sur un plateau, dans le repère de la balance
export function balance(o: { label: string; toucher?: (id: string, el: HTMLElement) => void; petite?: boolean }): Balance {
  const fleau = h("div", { class: "ct-fleau", html: calque("cassetetes/balance-fleau") });
  const plateaux = [0, 1].map((k) => h("div", { class: "ct-plateau", "data-cote": String(k) }, h("div", { class: "ct-tige", style: `left:${pc((LB / 2 + (k ? 1 : -1) * BRAS_BALANCE - 115) / LB)};top:${pc((PLATEAU_BALANCE - 14) / HB)};width:${pc(230 / LB)};height:${pc(90 / HB)}`, html: calque("cassetetes/balance-plateau") }), h("div", { class: "ct-charge", style: `left:${pc((LB / 2 + (k ? 1 : -1) * BRAS_BALANCE - COTE_CHOSE / 2) / LB)};top:${pc((PLATEAU_BALANCE + 5 - COTE_CHOSE) / HB)};width:${pc(COTE_CHOSE / LB)};height:${pc(COTE_CHOSE / HB)}` })));
  const el = h("div", { class: `ct-balance${o.petite ? " ct-petite" : ""}`, role: "group", "aria-label": o.label }, h("div", { class: "ct-pied", "aria-hidden": "true", html: calque("cassetetes/balance-pied") }), plateaux[0], plateaux[1], fleau);
  let angle = 0, tour = 0;
  const poserAngle = (a: number) => {
    angle = a;
    const t = (a * Math.PI) / 180, dx = BRAS_BALANCE * (1 - Math.cos(t)), dy = BRAS_BALANCE * Math.sin(t);
    fleau.style.transform = `rotate(${a.toFixed(2)}deg)`;
    plateaux[0].style.transform = `translate(${pc(dx / LB)},${pc(-dy / HB)})`; plateaux[1].style.transform = `translate(${pc(-dx / LB)},${pc(dy / HB)})`;
  };
  poserAngle(0);
  return {
    el, plateau: (k) => plateaux[k].lastElementChild as HTMLElement, chose: (id) => el.querySelector<HTMLElement>(`[data-t="${id}"]`),
    mettre(k, choses) {
      const n = choses.length, charge = plateaux[k].lastElementChild as HTMLElement;
      charge.className = `ct-charge${n > 1 ? " ct-tas" : ""}`;
      charge.replaceChildren(...choses.map((x) => {
        const b = h(o.toucher ? "button" : "span", { ...(o.toucher ? { type: "button", "data-t": x.id } : { role: "img" }), class: "ct-chose", "aria-label": Maj(x.nom), style: `--t:${x.taille ?? 1}`, html: x.html });
        if (o.toucher) b.addEventListener("click", () => o.toucher!(x.id, b));
        return b;
      }));
    },
    async pencher(vers, tout) {
      const moi = ++tour, de = angle;
      if (tout || mouvementReduit() || typeof requestAnimationFrame !== "function") { poserAngle(vers); return; }
      const t0 = performance.now(), DUREE = 1100;
      await new Promise<void>((fini) => {
        const pas = (t: number) => {
          if (moi !== tour || !el.isConnected) { fini(); return; }
          const s = Math.min(1, Math.max(0, (t - t0) / DUREE));
          // un balancement qui s'éteint
          poserAngle(s >= 1 ? vers : vers + (de - vers) * Math.exp(-5.2 * s) * Math.cos(9.5 * s));
          if (s >= 1) fini(); else requestAnimationFrame(pas);
        };
        requestAnimationFrame(pas);
      });
    },
  };
}
export const aPeser = (id: string, taille = 1): SurPlateau => ({ id, html: dessin(PESE[id].e), nom: PESE[id].nom, taille });
export const jouet = (id: string): SurPlateau => ({ id, html: dessin(JOUET[id].e), nom: JOUET[id].nom });
export const CUBE = imgHTML("cassetetes/cube");

// ---------- Les grilles ----------
export interface VueGrille { el: HTMLElement; reserve: HTMLElement; pieces: () => HTMLElement[]; vides: () => HTMLElement[]; case: (i: number) => HTMLElement; remplir: (i: number, id: string) => void }
export const imageCase = (id: string) => dessin(imageDeGrille(id).e);
export function grille(depart: Grille, images: readonly string[], label = "La grille"): VueGrille {
  const n = Math.round(Math.sqrt(depart.length)), pas = (640 - 68 + 10) / n, c = pas - 10;
  const place = (i: number) => `left:${pc((34 + (i % n) * pas) / 640)};top:${pc((30 + Math.floor(i / n) * pas) / 640)};width:${pc(c / 640)};height:${pc(c / 640)}`;
  const nom = (i: number) => `Case vide, ligne ${Math.floor(i / n) + 1}, colonne ${(i % n) + 1}`;
  const cases = depart.map((x, i) => (x === null
    ? h("button", { type: "button", class: "ct-case ct-vide", "data-place": String(i), style: place(i), "aria-label": nom(i) })
    : h("span", { class: "ct-case", role: "img", style: place(i), "aria-label": Maj(imageDeGrille(x).nom), html: imageCase(x) })));
  const pieces = images.map((id) => h("button", { type: "button", class: "card ct-piece ct-image", "data-piece": id, "aria-label": Maj(imageDeGrille(id).nom), html: imageCase(id) }));
  const el = h("div", { class: `ct-grille ct-grille-${n}`, role: "group", "aria-label": label, style: "" }, h("div", { class: "ct-bois", "aria-hidden": "true", html: imgHTML(`cassetetes/grille-${n}`) }), ...cases);
  return {
    el, reserve: h("div", { class: "ct-reserve", role: "group", "aria-label": "Les images à poser" }, ...pieces), pieces: () => pieces, vides: () => cases.filter((x) => x.classList.contains("ct-vide")), case: (i) => cases[i],
    remplir(i, id) {
      const b = cases[i], s = h("span", { class: "ct-case ct-posee", role: "img", style: place(i), "aria-label": Maj(imageDeGrille(id).nom), html: imageCase(id) });
      b.replaceWith(s); cases[i] = s;
      s.firstElementChild?.animate?.([{ transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: mouvementReduit() ? 1 : 260, easing: "ease-out" });
    },
  };
}

// ---------- Les fiches d'indices ----------
const BARRE = `<svg class="ct-barre" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 86 L86 14" stroke="#FFFDF8" stroke-width="15" stroke-linecap="round"/><path d="M14 86 L86 14" stroke="#543F8A" stroke-width="8.5" stroke-linecap="round"/></svg>`;
function fiche(k: number, dit: string, html: string, non: boolean, redire: (t: string) => void): HTMLElement {
  // (data-bin : l'hôte lit les fiches l'une après l'autre, après la question ; chacune s'éclaire quand elle est dite)
  const b = h("button", { type: "button", class: "ct-fiche", "data-bin": `indice-${k}`, "data-say": dit, "data-reecouter": "", "aria-label": `Réécouter l'indice : ${dit}`, html: `<span class="ct-signe">${html}${non ? BARRE : ""}</span>` });
  b.addEventListener("click", () => { sfx.tap(); redire(dit); });
  return b;
}
export const traitDe = (genre: "cousins" | "animaux", t: string) => (genre === "cousins" ? TRAITS_COUSINS : TRAITS_ANIMAUX)[t];
export const ditIndice = (genre: "cousins" | "animaux", i: Indice) => { const t = traitDe(genre, i.trait); return i.non ? t.non : t.oui; };
export const fiches = (genre: "cousins" | "animaux", l: readonly Indice[], redire: (t: string) => void) =>
  h("div", { class: "ct-fiches", role: "group", "aria-label": "Les indices" }, ...l.map((i, k) => fiche(k, ditIndice(genre, i), imgHTML(traitDe(genre, i.trait).image), !!i.non, redire)));
/** Un indice de la tour : une petite tour et l'étage (ou l'un au-dessus de l'autre). */
export function fichesTour(l: readonly IndiceTour[], redire: (t: string) => void): HTMLElement {
  const tete = (id: string, cls = "") => `<span class="ct-tete ${cls}">${dessin(CHOSE[id].e)}</span>`;
  return h("div", { class: "ct-fiches ct-fiches-tour", role: "group", "aria-label": "Les indices" }, ...l.map((i, k) => {
    if ("etage" in i) return fiche(k, ditTour(i), `<span class="ct-chez">${tete(i.qui)}<span class="ct-mini">${[2, 1, 0].map((e) => `<span class="ct-mini-etage${e === i.etage ? " ct-ici" : ""}"></span>`).join("")}</span></span>`, !!i.non, redire);
    const [haut, bas] = i.sens === "dessus" ? [i.qui, i.de] : [i.de, i.qui];
    return fiche(k, ditTour(i), `<span class="ct-pile">${tete(haut, haut === i.qui ? "ct-sujet" : "")}<span class="ct-sol"></span>${tete(bas, bas === i.qui ? "ct-sujet" : "")}</span>`, false, redire);
  }));
}

// ---------- Les suspects ----------
export const cousinHTML = (id: string) => ["", ...COUSINS[id].map((t) => `-${t}`)].map((t) => calque(`cassetetes/cousin${t}`)).join("");
const LU: Record<string, string> = { chapeau: "un chapeau", lunettes: "des lunettes", fleur: "une fleur", rouge: "une écharpe rouge", bleue: "une écharpe bleue", jaune: "une écharpe jaune" };
export function suspects(genre: "cousins" | "animaux", l: readonly string[], choisir: (id: string, b: HTMLElement) => void): HTMLElement {
  return h("div", { class: `ct-suspects n${l.length} ct-${genre}` }, ...l.map((id) => {
    const nom = genre === "cousins" ? `Un cousin, avec ${COUSINS[id].map((t) => LU[t]).join(" et ")}` : Maj(CHOSE[id].nom);
    const b = h("button", { type: "button", class: "card ct-suspect", "data-t": id, "aria-label": nom, html: genre === "cousins" ? `<span class="ct-photo">${cousinHTML(id)}</span>` : dessin(CHOSE[id].e) });
    b.addEventListener("click", () => choisir(id, b));
    return b;
  }));
}

// ---------- La tour ----------
export interface VueTour { el: HTMLElement; pieces: () => HTMLElement[]; places: () => HTMLElement[]; tete: (id: string) => HTMLElement | null; loger: (id: string, etage: number) => Promise<void>; /** « il n'habite pas là » : sa tête barrée, à cet étage */ barrer: (place: HTMLElement | null, id?: string) => void; reserve: HTMLElement; tour: HTMLElement }
const NOMS_ETAGES = ["L'étage du bas", "L'étage du milieu", "L'étage du haut"];
export function tour(habitants: readonly string[], fichesEl: HTMLElement): VueTour {
  const places = [2, 1, 0].map((e) => h("button", { type: "button", class: "ct-etage", "data-place": String(e), "aria-label": `${NOMS_ETAGES[e]}, vide`, style: `top:${pc((242 + (2 - e) * 162 - 69) / 700)}` }));
  const pieces = habitants.map((id) => h("button", { type: "button", class: "card ct-piece ct-habitant", "data-piece": id, "aria-label": Maj(CHOSE[id].nom), html: dessin(CHOSE[id].e) }));
  const t = h("div", { class: "ct-tour", role: "group", "aria-label": "La tour de Rico" }, h("div", { class: "ct-bois", "aria-hidden": "true", html: calque("cassetetes/tour") }), ...places);
  const reserve = h("div", { class: "ct-reserve ct-amis" }, ...pieces);
  return {
    el: h("div", { class: "ct-scene-tour" }, t, h("div", { class: "ct-a-cote" }, fichesEl, reserve)), tour: t, reserve,
    pieces: () => pieces.filter((p) => !p.classList.contains("ct-partie")), places: () => places.filter((p) => !p.classList.contains("ct-pleine")),
    tete: (id) => t.querySelector(`[data-loge="${id}"]`),
    async loger(id, etage) {
      const p = pieces.find((x) => x.dataset.piece === id)!, l = places[2 - etage];
      l.classList.add("ct-pleine"); p.classList.add("ct-partie"); p.setAttribute("aria-hidden", "true"); p.tabIndex = -1;
      await voler(p, l);
      l.setAttribute("aria-label", `${NOMS_ETAGES[etage]} : ${CHOSE[id].nom}`);
      l.innerHTML = `<span class="ct-loge" data-loge="${id}">${dessin(CHOSE[id].e)}</span>`;
    },
    barrer(place, id) {
      t.querySelectorAll(".ct-pas-ici").forEach((x) => x.remove());
      if (place && id) place.insertAdjacentHTML("beforeend", `<span class="ct-pas-ici">${dessin(CHOSE[id].e)}${BARRE}</span>`);
    },
  };
}

// ---------- Avant la première question de balance : l'essayer ----------
type Dire = (t: string) => Promise<void>;
export const ESSAI = {
  texte: "Voici la balance de Rico. Pose quelque chose de chaque côté, et regarde bien.",
  touche: "Touche une image : elle se pose sur la balance.", glisse: "Glisse une image sur un plateau de la balance.",
  encore: "Le plus lourd fait descendre la balance. Essaie encore, avec autre chose.",
  fin: "Tu sais t'en servir. Maintenant, à toi de jouer !",
  resultat: (lourd: string, leger: string) => { const x = PESE[lourd], y = PESE[leger]; return `${Maj(x.nom)} ${x.pl ? "sont" : "est"} plus ${x.pl ? "lourds" : x.f ? "lourde" : "lourd"} que ${y.nom}.`; },
};
export const A_ESSAYER = ["plume", "brique", "pomme", "fraise"] as const;
/** L'enfant pose deux choses, la balance penche, Rico dit laquelle est la plus lourde ; deux fois. */
export function essaiBalance(dire: Dire): ScenePartie {
  let finir: () => void = () => {}, fini = false, occupe = false, pesees = 0, enVol = "", attente: [string, 0 | 1 | null] | null = null, aDire = "";
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const b = balance({ label: "La balance de Rico" }), sur: (string | null)[] = [null, null];
  const pieces = A_ESSAYER.map((id) => h("button", { type: "button", class: "card ct-piece ct-image", "data-piece": id, "aria-label": Maj(PESE[id].nom), html: dessin(PESE[id].e) }));
  // la moitié de la balance prend le doigt : le plateau seul serait trop mince
  const cotes = [0, 1].map((k) => h("span", { class: "ct-moitie", "data-place": String(k), "aria-hidden": "true" }));
  b.el.append(...cotes);
  const suite = h("button", { type: "button", class: "round ok es-suite", "aria-label": "Commencer à jouer", html: icon("arrow", "#fff", 3) });
  const el = h("div", { class: "ct-essai" }, b.el, h("div", { class: "ct-reserve" }, ...pieces, suite));
  const dehors = () => pieces.filter((p) => !p.classList.contains("ct-partie"));
  suite.addEventListener("click", () => { sfx.tap(); finir(); });
  const montrer = (id: string | null, oui: boolean) => { const p = pieces.find((x) => x.dataset.piece === id); p?.classList.toggle("ct-partie", !oui); if (p) p.tabIndex = oui ? 0 : -1; };
  // (sans plateau choisi : celui qui est vide, sinon celui de la première posée)
  async function mettre(id: string, plateau: 0 | 1 | null) {
    if (fini) return;
    // l'enfant va vite : son geste attend que la balance ait fini de pencher
    if (occupe) { if (id !== enVol) attente = [id, plateau]; return; }
    const p = dehors().find((x) => x.dataset.piece === id), libre = sur.findIndex((x) => !x), k = plateau ?? ((libre < 0 ? pesees % 2 : libre) as 0 | 1), avant = sur[k];
    if (!p) return;
    occupe = true; enVol = id; aDire = "";
    if (avant) montrer(avant, true);
    await voler(p, b.plateau(k), p.innerHTML);
    montrer(id, false); sur[k] = id; sfx.drum();
    b.mettre(k, [aPeser(id, id === "fraise" ? 0.72 : 1)]);
    const g = sur[0] ? 1 + PESE[sur[0]].g : 0, d = sur[1] ? 1 + PESE[sur[1]].g : 0;
    // (la balance ne montre que qui est le plus lourd, et beaucoup ou un peu)
    await b.pencher(penche(Math.log10(1 + g) * 2, Math.log10(1 + d) * 2));
    occupe = false;
    if (fini || !el.isConnected) return;
    const deux = !!sur[0] && !!sur[1], suivant = attente; attente = null;
    if (deux) pesees++;
    if (suivant) { void mettre(...suivant); return; }
    if (sur[0] && sur[1]) {
      const [lourd, leger] = PESE[sur[0]].g > PESE[sur[1]].g ? sur as string[] : [sur[1], sur[0]];
      aDire = ESSAI.resultat(lourd, leger); await conclure();
    }
  }
  /** Ce que la balance vient de montrer, puis la suite. (Une autre pesée a commencé, ou « Revenir à la carte ? » est ouvert : on s'arrête là.) */
  async function conclure() {
    const moi = aDire;
    await dire(moi);
    if (fini || !el.isConnected || moi !== aDire || recouverte(el)) return;
    if (pesees >= 2) { await dire(ESSAI.fin); if (!recouverte(el)) finir(); } else await dire(ESSAI.encore);
  }
  poseur(el, {
    direct: true, pieces: dehors, places: () => cotes, actif: () => !fini,
    poser: (p, l) => void mettre(p.dataset.piece!, l ? (Number(l.dataset.place) as 0 | 1) : null),
  });
  const etape: Etape = {
    get texte() { return pesees ? ESSAI.encore : ESSAI.texte; },
    indice: (k) => {
      if (k <= 1) return ESSAI.touche;
      if (k === 2) return ESSAI.glisse;
      const p = dehors()[0]; if (p) glow(p);
      if (k === 3) return ESSAI.touche;
      return aide(dire, el, ESSAI.touche, async () => { while (!fini && el.isConnected && pesees < 1) { if (occupe) { await sleep(80); continue; } const q = dehors()[0]; if (!q) break; await mettre(q.dataset.piece!, null); } });
    },
  };
  const scene = partie("balance", el, "à la maison, soupesez deux objets, un dans chaque main : lequel est le plus lourd ?", fin, () => etape);
  // « Non, je reste » : ce que la fenêtre a coupé se redit
  scene.reprendre = () => { if (aDire && !occupe && !fini) void conclure(); };
  return scene;
}

// ---------- Avant la première grille : la règle ----------
export const REGLE = {
  texte: "Regarde cette grille. Touche une flèche : sur une ligne, chaque image ne vient qu'une fois.",
  colonne: "Et maintenant, touche une flèche du haut. Dans une colonne non plus, jamais deux fois la même image.",
  fin: "C'est la règle : jamais deux fois la même image, ni sur une ligne, ni dans une colonne.",
  touche: "Touche une flèche.", touche2: "Les flèches sont au bord de la grille.",
};
const FLECHE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12 H18 M12 6 L18 12 L12 18" fill="none" stroke="#543F8A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** Une grille finie. L'enfant touche une ligne, puis une colonne : ses images se nomment et sautent l'une après l'autre. */
export const REGLE_IMAGES = ["pomme", "banane", "raisin"] as const;
export function regleGrille(dire: Dire, images: readonly string[] = REGLE_IMAGES): ScenePartie {
  let finir: () => void = () => {}, fini = false, etape: "ligne" | "colonne" = "ligne", occupe = false;
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const carre = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => images[(i + j) % 3])), g = grille(carre, []);
  const fleches = [...[0, 1, 2].map((k) => ["ligne", k] as const), ...[0, 1, 2].map((k) => ["colonne", k] as const)].map(([sorte, k]) => {
    const b = h("button", { type: "button", class: `ct-fleche ct-${sorte}`, "data-fleche": `${sorte}-${k}`, style: `--k:${k}`, "aria-label": `${sorte === "ligne" ? "La ligne" : "La colonne"} ${k + 1}`, html: FLECHE });
    b.addEventListener("click", () => void montrer(sorte, k)); return b;
  });
  const cadre = h("div", { class: "ct-regle" }, g.el, ...fleches);
  // toucher une image : sa ligne (puis sa colonne) se montre aussi
  g.el.addEventListener("click", (e) => { const i = [...carre.keys()].find((k) => g.case(k).contains(e.target as Node)); if (i !== undefined) void montrer(etape, etape === "ligne" ? Math.floor(i / 3) : i % 3); });
  const allumer = () => fleches.forEach((f) => { const ici = f.classList.contains(`ct-${etape}`); f.classList.toggle("ct-allumee", ici); f.toggleAttribute("disabled", !ici); });
  allumer();
  async function montrer(sorte: "ligne" | "colonne", k: number) {
    if (occupe || fini || sorte !== etape) return;
    occupe = true; sfx.tap();
    const l = [0, 1, 2].map((j) => (sorte === "ligne" ? k * 3 + j : j * 3 + k));
    g.el.querySelectorAll(".ct-lue").forEach((x) => x.classList.remove("ct-lue"));
    for (const i of l) {
      if (fini || !cadre.isConnected) return;
      const c = g.case(i); c.classList.add("ct-lue"); void vague([c]);
      await dire(`${Maj(imageDeGrille(carre[i]).nom)}.`);
      await pause(80);
    }
    occupe = false;
    if (fini || !cadre.isConnected || recouverte(cadre)) return;
    if (etape === "ligne") { etape = "colonne"; allumer(); await dire(REGLE.colonne); } else { etape = "ligne"; fleches.forEach((f) => { f.classList.remove("ct-allumee"); f.setAttribute("disabled", ""); }); await dire(REGLE.fin); finir(); }
  }
  const etapeDe = (sorte: "ligne" | "colonne", texte: string): Etape => ({
    texte,
    indice: (k) => {
      if (k <= 1) return REGLE.touche;
      const f = fleches.find((x) => x.classList.contains(`ct-${sorte}`)); if (f) glow(f);
      if (k < 4) return REGLE.touche2;
      return aide(dire, cadre, REGLE.touche, () => montrer(sorte, 0));
    },
  });
  const etapes = { ligne: etapeDe("ligne", REGLE.texte), colonne: etapeDe("colonne", REGLE.colonne) };
  return partie("regle-grille", cadre, "une ligne va de gauche à droite, une colonne de haut en bas : montrez-les du doigt ensemble.", fin, () => etapes[etape]);
}

// ---------- À la fin d'une partie : le coffre de Rico ----------
export const FORMES_CLES: Record<string, string> = { rond: "ronde", carre: "carrée", triangle: "en triangle", etoile: "en étoile", coeur: "en cœur", lune: "en lune" };
export const COFFRE = {
  texte: "Voici le coffre de Rico. Il a trois serrures. Glisse chaque clé dans la bonne serrure !",
  non: "Cette clé n'entre pas ici. Regarde sa forme.", encore: "Regarde la forme de la clé, et cherche la serrure pareille.",
  fin: "Oh, un trésor ! Bravo, tu as ouvert le coffre de Rico.", clic: "Clac !",
};
const TRESORS = ["👑", "💎", "🪙", "⭐", "🧸", "🎁"];
/** Trois clés, trois serrures de la même forme. Rien n'est noté : une clé qui n'entre pas revient à sa place. */
export function coffre(dire: Dire, melange: <T>(l: readonly T[]) => T[]): ScenePartie {
  let finir: () => void = () => {}, fini = false, prises = 0, ouvertes = 0, refus = 0;
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const formes = melange(Object.keys(FORMES_CLES)).slice(0, 3);
  const serrures = formes.map((f, i) => h("button", { type: "button", class: "ct-serrure", "data-place": f, style: `left:${pc((160 + i * 120 - 60) / 560)}`, "aria-label": `La serrure ${FORMES_CLES[f]}`, html: calque(`cassetetes/serrure-${f}`) }));
  const cles = melange(formes).map((f) => h("button", { type: "button", class: "card ct-piece ct-cle", "data-piece": f, "aria-label": `La clé ${FORMES_CLES[f]}`, html: imgHTML(`cassetetes/cle-${f}`) }));
  const boite = h("div", { class: "ct-coffre", role: "group", "aria-label": "Le coffre de Rico" }, h("div", { class: "ct-bois ct-ferme", "aria-hidden": "true", html: calque("cassetetes/coffre-ferme") }), h("div", { class: "ct-bois ct-ouvert", "aria-hidden": "true", html: calque("cassetetes/coffre-ouvert") }), ...serrures);
  const el = h("div", { class: "ct-scene-coffre" }, boite, h("div", { class: "ct-reserve" }, ...cles));
  const reste = () => cles.filter((c) => !c.classList.contains("ct-partie"));
  async function essayer(c: HTMLElement, s: HTMLElement) {
    if (fini || !reste().includes(c)) return;
    if (c.dataset.piece !== s.dataset.place) { refus++; sfx.soft(); c.classList.remove("wobble"); void c.offsetWidth; c.classList.add("wobble"); void dire(COFFRE.non); return; }
    prises++; const avant = refus; s.classList.add("ct-tournee"); glow(s, false);
    c.classList.add("ct-partie"); c.tabIndex = -1; c.setAttribute("aria-hidden", "true"); glow(c, false);
    await voler(c, s, c.innerHTML, 300);
    s.setAttribute("aria-label", `La serrure ${FORMES_CLES[s.dataset.place!]}, ouverte`); s.insertAdjacentHTML("beforeend", imgHTML(`cassetetes/cle-${s.dataset.place}`, "ct-dedans")); sfx.drum();
    // (une autre clé n'est pas entrée, entre-temps : c'est cela qu'on dit)
    if (++ouvertes < 3) { if (ouvertes === prises && avant === refus) void dire(COFFRE.clic); return; }
    await pause(420);
    if (!el.isConnected) { finir(); return; }
    boite.classList.add("ct-est-ouvert"); sfx.success();
    boite.append(...melange(TRESORS).slice(0, 3).map((e, i) => h("span", { class: "ct-tresor", style: `--i:${i}`, "aria-hidden": "true", html: dessin(e) })));
    await dire(COFFRE.fin);
    await pause(500); finir();
  }
  poseur(el, { pieces: reste, places: () => serrures.filter((s) => !s.classList.contains("ct-tournee")), actif: () => !fini, poser: (c, s) => { if (s) void essayer(c, s); } });
  const etape: Etape = {
    texte: COFFRE.texte,
    indice: (k) => {
      const c = reste()[0], s = serrures.find((x) => x.dataset.place === c?.dataset.piece);
      if (k <= 1 || !c || !s) return COFFRE.encore;
      glow(c); glow(s);
      return k < 4 ? COFFRE.encore : aide(dire, el, COFFRE.encore, () => essayer(c, s));
    },
  };
  return partie("coffre", el, "demandez-lui le nom de la forme de chaque clé, avant de l'essayer.", fin, () => etape);
}

const u = (n: number, min = 0) => (min ? `max(${min}px,calc(var(--u) * ${n}))` : `calc(var(--u) * ${n})`);
export const CASSETETES_SCENE_CSS = `
.ct-colonne{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:${u(16, 8)}}
.ct-cartes{display:flex;flex-wrap:wrap;justify-content:center;gap:${u(24, 12)}}
.ct-carte{width:${u(214, 104)};aspect-ratio:1;padding:${u(16, 8)}}
.ct-carte img,.ct-image img,.ct-habitant img,.ct-suspect>img,.ct-modele img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.ct-quatre .ct-carte{width:${u(236, 110)}}
.ct-modele{width:${u(230, 120)};height:${u(230, 120)}}
.ct-pale{opacity:.28;transition:opacity var(--duree-moyen,.3s) ease-out}
.ct-carte.ct-pale{pointer-events:none}

.ct-ranger{--ct-h:${u(212, 92)};flex:1 1 0;min-height:0;width:min(96vw,${u(1000)});display:flex;flex-direction:column;justify-content:space-evenly;align-items:stretch}
.ct-ranger.n3{width:min(96vw,${u(820)})}
.ct-haut,.ct-bas{position:relative}
.ct-rang{display:flex;align-items:flex-end;justify-content:space-evenly;padding:0 ${u(24, 6)}}
.ct-place,.ct-a-ranger{position:relative;flex:1 1 0;min-width:${u(78, 78)};max-width:${u(230)};height:var(--ct-h);display:flex;align-items:flex-end;justify-content:center;padding:0;background:none;border:none}
.ct-a-ranger::after{content:"";position:absolute;inset:-6px -4px -18px}
.ct-place::before{content:"";position:absolute;left:12%;right:12%;bottom:3px;height:62%;box-sizing:border-box;border:max(3px,calc(var(--u) * 4)) dashed #A48BE8;border-radius:${u(24, 14)};background:rgba(255,253,248,.62)}
.ct-place.ct-pleine::before{display:none}
.ct-place.ct-dessous::before,.ct-place.glow::before{border-style:solid;border-color:#B87300;background:#FFF6DC}
.ct-place.glow{animation:none;box-shadow:none}
.ct-debout{display:flex;align-items:flex-end;justify-content:center;width:100%;height:calc(var(--ct-h,100%) * var(--t));pointer-events:none}
.ct-debout img{display:block;height:100%;width:auto;max-width:100%;object-fit:contain;object-position:50% 100%}
.ct-planche{margin-top:max(-7px,calc(var(--u) * -7));pointer-events:none}
.ct-planche img{display:block;width:100%;height:auto}
.ct-coin{height:${u(26, 14)};margin:0 3%;background:linear-gradient(90deg,#D5C8F8,#8C6BE0);clip-path:polygon(0 82%,100% 0,100% 100%,0 100%);border-radius:0 0 8px 8px}
.ct-coin.ct-descend{background:linear-gradient(90deg,#8C6BE0,#D5C8F8);clip-path:polygon(0 0,100% 82%,100% 100%,0 100%)}
.ct-a-ranger.ct-partie{visibility:hidden}

.ct-balance{position:relative;flex:0 1 auto;width:min(94vw,${u(680)});aspect-ratio:640/440}
.ct-avec>.ct-balance{width:min(94vw,${u(545)})}
.ct-balance.ct-petite{width:min(46vw,${u(480)})}
.ct-deux{display:flex;justify-content:center;gap:${u(28, 8)}}
.ct-pied,.ct-fleau,.ct-plateau{position:absolute;inset:0;pointer-events:none}
.ct-fleau{transform-origin:50% ${pc(214 / 440)}}
.ct-tige,.ct-charge{position:absolute}
.ct-chose{position:absolute;inset:0;padding:0;border:none;background:none;border-radius:${u(26, 14)}}
button.ct-chose,button.ct-cubes{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ct-chose>img{position:absolute;left:50%;bottom:0;width:calc(88% * var(--t));height:auto;transform:translateX(-50%);pointer-events:none}
button.ct-chose::after,button.ct-cubes::after{content:"";position:absolute;inset:-22% -20% -36%}
.ct-chose.glow{box-shadow:0 0 0 max(5px,calc(var(--u) * 7)) rgba(255,193,69,.75)}
button.ct-cubes.glow{animation:none;border-radius:${u(18, 10)};box-shadow:0 0 0 max(5px,calc(var(--u) * 7)) rgba(255,193,69,.75)}
.ct-chose.right{box-shadow:0 0 0 max(5px,calc(var(--u) * 7)) var(--juste-halo)}
.ct-surprise{position:absolute;left:18%;right:18%;bottom:58%;aspect-ratio:1;animation:ct-sort .36s cubic-bezier(.3,1.4,.5,1) both}
.ct-surprise img{display:block;width:100%;height:100%;object-fit:contain}
@keyframes ct-sort{from{transform:translateY(60%) scale(.4);opacity:0}to{transform:none;opacity:1}}
.ct-cubes{position:absolute;inset:0;display:flex;flex-wrap:wrap-reverse;align-content:flex-start;justify-content:center;padding:0;border:none;background:none}
.ct-cubes img{width:32%;height:auto;margin:0 -.4% -3%;pointer-events:none}
.ct-deviner .ct-carte{width:${u(204, 112)};--ct-h:${u(166, 88)}}
.ct-plus{position:relative;width:${u(172, 104)}}
.ct-plus>img{width:72%;height:72%}
.ct-signe-plus{position:absolute;right:${u(10, 5)};bottom:${u(10, 5)};width:${u(62, 36)};height:${u(62, 36)};border-radius:50%;background:#FFFDF8;border:3px solid #A48BE8;display:flex;align-items:center;justify-content:center}

.ct-scene-grille{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(56, 16)}}
.ct-grille{position:relative;flex:none;width:min(62vw,${u(560)});aspect-ratio:1}
.ct-bois{position:absolute;inset:0;pointer-events:none}
.ct-bois>img:not(.calque){display:block;width:100%;height:100%}
.ct-case{position:absolute;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:2.2%;border:none;background:none;border-radius:${u(20, 12)};transition:box-shadow .2s,background .2s}
.ct-case img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.ct-vide{cursor:pointer;border:max(3px,calc(var(--u) * 4)) dashed #A48BE8;background:rgba(255,253,248,.75)}
.ct-vide.ct-visee,.ct-vide.ct-dessous{border-style:solid;border-color:#6B4DB6;background:#F3EEFD}
.ct-vide.glow{animation:none;border-style:solid;border-color:#B87300;background:#FFF1C6;box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(255,193,69,.6)}
.ct-lue{background:rgba(255,226,150,.75)}
.ct-conflit{box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) #8C6BE0;background:#F3EEFD}
.ct-reserve{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:${u(20, 10)}}
.ct-scene-grille .ct-reserve{flex-direction:column}
.ct-image{width:${u(140, 92)};aspect-ratio:1;padding:${u(12, 6)}}

.ct-fiches{flex:none;display:flex;justify-content:center;gap:${u(18, 10)}}
.ct-fiche{position:relative;width:${u(154, 92)};height:${u(154, 92)};box-sizing:border-box;padding:${u(12, 7)};border:max(3px,calc(var(--u) * 4)) solid #C9B9F4;border-radius:${u(24, 14)};background:linear-gradient(180deg,#FFFFFF,#F6F1FE);cursor:pointer;-webkit-tap-highlight-color:transparent}
.ct-fiche.saying{border-color:#8C6BE0;box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(140,107,224,.4)}
.ct-signe{position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:100%;pointer-events:none}
.ct-signe>img{display:block;max-width:100%;max-height:100%;object-fit:contain}
.ct-barre{position:absolute;inset:-4%;width:108%;height:108%}
.ct-chez{display:flex;align-items:center;justify-content:center;gap:8%;width:100%;height:100%}
.ct-chez .ct-tete{width:54%}
.ct-mini{display:flex;flex-direction:column;gap:4%;width:34%;height:92%;padding:3%;box-sizing:border-box;border-radius:8px;background:#8C6BE0}
.ct-mini-etage{flex:1 1 0;min-height:0;border-radius:5px;background:#E6DEFA}
.ct-mini-etage.ct-ici{background:#FFC93C;box-shadow:inset 0 0 0 2px #B87300}
.ct-tete{display:flex;align-items:center;justify-content:center;height:100%}
.ct-tete img{height:100%;width:auto;max-width:100%;object-fit:contain}
.ct-pile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;height:100%}
.ct-pile .ct-tete{height:42%;padding:2px 10px;border-radius:10px}
.ct-pile .ct-sujet{background:#FFE7A6}
.ct-sol{flex:none;width:86%;height:max(4px,calc(var(--u) * 6));border-radius:4px;background:#C28A55}

.ct-scene-qui{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(40, 14)}}
.ct-scene-qui .ct-fiches{flex-direction:column}
.ct-suspects{display:grid;justify-content:center;gap:${u(18, 10)};grid-template-columns:repeat(2,auto)}
.ct-suspects.n6{grid-template-columns:repeat(3,auto)}
.ct-suspect{position:relative;width:${u(262, 128)};height:${u(262, 128)};padding:${u(12, 6)};overflow:hidden}
.ct-suspect.right{overflow:visible}
.ct-photo{position:relative;display:block;height:100%;aspect-ratio:260/270;overflow:hidden;border-radius:${u(16, 10)};background:linear-gradient(180deg,#EDE6FC,#D9CDF7)}
.ct-cousins .ct-suspect{padding:${u(9, 5)}}

.ct-scene-tour{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(70, 16)}}
.ct-tour{position:relative;flex:none;height:min(100%,${u(600)});aspect-ratio:460/700}
.ct-etage{position:absolute;left:${pc(132 / 460)};width:${pc(196 / 460)};height:${pc(138 / 700)};box-sizing:border-box;padding:0;border:max(3px,calc(var(--u) * 4)) dashed #A48BE8;border-radius:${u(20, 12)};background:rgba(255,253,248,.45);display:flex;align-items:flex-end;justify-content:center;cursor:pointer}
.ct-etage::after{content:"";position:absolute;inset:-5% -34%}
.ct-etage.ct-visee,.ct-etage.ct-dessous{border-style:solid;border-color:#543F8A;background:rgba(255,253,248,.85)}
.ct-etage.ct-pleine{border-color:transparent;background:none;cursor:default}
.ct-etage.glow{animation:none;border-style:solid;border-color:#B87300;background:#FFF1C6;box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(255,193,69,.7)}
.ct-pas-ici{position:relative;display:flex;align-items:flex-end;justify-content:center;height:96%;aspect-ratio:1;pointer-events:none}
.ct-pas-ici img{height:100%;width:auto;max-width:100%;object-fit:contain;opacity:.5}
.ct-loge{display:flex;align-items:flex-end;justify-content:center;width:100%;height:96%}
.ct-loge img{height:100%;width:auto;max-width:94%;object-fit:contain;object-position:50% 100%}
.ct-a-cote{display:flex;flex-direction:column;align-items:center;gap:${u(48, 18)}}
.ct-habitant{width:${u(170, 96)};aspect-ratio:1;padding:${u(14, 7)}}
.ct-habitant.ct-partie{visibility:hidden}
.ct-fiches-tour .ct-fiche{width:${u(208, 112)};height:${u(172, 96)}}

.ct-boites{align-items:flex-start}
.ct-boite{position:relative;display:block;width:${u(300, 150)};aspect-ratio:300/240}
.ct-boites .tbinart{width:auto;height:auto}
.ct-boites .tlab{font-size:max(15px,calc(var(--u) * 24))}
.ct-boite>img{display:block;width:100%;height:100%;object-fit:contain}
.ct-etiquette{position:absolute;left:22%;right:22%;top:42%;bottom:18%;display:flex;align-items:center;justify-content:space-evenly}
.ct-etiquette img{height:84%;width:auto;max-width:48%;object-fit:contain}
.panel.ct-table{background:none;border:none;box-shadow:none;gap:${u(20, 8)}}
.ct-table .titem{width:${u(150, 84)};height:${u(150, 84)}}
.ct-table .titem img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.tghost img{display:block;width:100%;height:100%;object-fit:contain}

.ct-essai{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly}
.ct-essai .ct-balance{width:min(94vw,${u(600)})}
.ct-moitie{position:absolute;top:0;bottom:34%;width:46%;border:none;background:none;padding:0;cursor:pointer;border-radius:30px}
.ct-moitie[data-place="0"]{left:-4%}.ct-moitie[data-place="1"]{right:-4%}
.ct-moitie.ct-dessous{background:rgba(255,226,150,.4)}
.ct-image.ct-partie{visibility:hidden}
.ct-regle{position:relative;margin:${u(86, 84)} 0 0 ${u(86, 84)}}
.ct-regle .ct-grille{width:min(56vw,${u(456)});cursor:pointer}
.ct-fleche{position:absolute;width:${u(78, 78)};height:${u(78, 78)};padding:0;border-radius:50%;border:3px solid #C9B9F4;background:#FFFDF8;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:opacity .3s}
.ct-fleche svg{width:64%;height:64%}
.ct-fleche[disabled]{opacity:.3;cursor:default}
.ct-fleche.ct-ligne{left:${u(-88, 0)};top:calc(5.3% + (89.4% / 3) * (var(--k) + .5) - max(39px,calc(var(--u) * 39)))}
.ct-fleche.ct-colonne{top:${u(-88, 0)};left:calc(5.3% + (89.4% / 3) * (var(--k) + .5) - max(39px,calc(var(--u) * 39)))}
.ct-fleche.ct-colonne svg{transform:rotate(90deg)}
.ct-allumee{border-color:#B87300;background:#FFF1C6}
.ct-regle .ct-fleche.ct-ligne{left:min(-84px,calc(var(--u) * -88))}
.ct-regle .ct-fleche.ct-colonne{top:min(-84px,calc(var(--u) * -88))}

.ct-scene-coffre{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly}
.ct-coffre{position:relative;flex:none;width:min(94vw,${u(500)});aspect-ratio:560/440}
.ct-ouvert.ct-bois{opacity:0}
.ct-est-ouvert .ct-ouvert{opacity:1}.ct-est-ouvert .ct-ferme{opacity:0}
.ct-bois{transition:opacity var(--duree-moyen,.3s) ease-out}
.ct-serrure{position:absolute;top:${pc((292 - 74) / 440)};width:${pc(120 / 560)};height:${pc(150 / 440)};padding:0;border:none;background:none;cursor:pointer;border-radius:22px}
.ct-serrure.ct-visee,.ct-serrure.ct-dessous{box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) #8C6BE0}
.ct-serrure.glow{animation:none;box-shadow:0 0 0 max(5px,calc(var(--u) * 7)) #FFC145}
.ct-dedans{position:absolute;left:14%;top:-6%;width:72%;height:auto;transform-origin:50% 40%;animation:ct-tourne .4s ease-out both;pointer-events:none}
@keyframes ct-tourne{from{transform:rotate(0)}to{transform:rotate(90deg)}}
.ct-cle{width:${u(150, 92)};height:${u(176, 104)};padding:${u(10, 5)}}
.ct-cle img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.ct-cle.ct-partie{visibility:hidden}
.ct-tresor{position:absolute;left:calc(16% + var(--i) * 24%);top:14%;width:20%;aspect-ratio:1;animation:ct-sort .4s cubic-bezier(.3,1.4,.5,1) both;animation-delay:calc(var(--i) * .12s)}
.ct-tresor img{display:block;width:100%;height:100%;object-fit:contain}

@media (orientation:portrait){
  .ct-colonne{justify-content:space-evenly}
  .ct-carte{width:${u(230, 104)}}.ct-quatre{max-width:${u(620)}}.ct-quatre .ct-carte{width:${u(280, 120)}}
  .ct-modele{width:${u(280, 130)};height:${u(280, 130)}}
  .ct-ranger{--ct-h:${u(270, 110)};width:96vw}
  .ct-scene-grille,.ct-scene-qui,.ct-scene-tour{flex-direction:column;justify-content:space-evenly;gap:${u(18, 10)}}
  .ct-grille{width:min(92vw,${u(620)})}
  .ct-scene-grille .ct-reserve,.ct-scene-qui .ct-fiches{flex-direction:row}
  .ct-image{width:${u(160, 92)}}
  .ct-suspects.n4 .ct-suspect{width:${u(310, 130)};height:${u(310, 130)}}
  .ct-suspects.n6{grid-template-columns:repeat(2,auto)}.ct-suspects.n6 .ct-suspect{width:${u(250, 120)};height:${u(218, 112)}}
  .ct-tour{height:${u(560)};flex:0 1 auto}
  .ct-a-cote{gap:${u(20, 12)}}
  .ct-petite{width:min(47vw,${u(400)})!important}
}
`;
