// Ce que l'enfant voit dans « Les métiers d'Octave » (livraison 6, lot 7) :
//   gens, objets : les cartes à toucher (un personnage en pied, un outil, un lieu, une phrase), avec leur nom dessous ;
//   chacun : des choses à rendre à trois personnages, ou trois personnages à emmener au travail (on glisse, ou on touche) ;
//   frise : une histoire en trois ou quatre images, à remettre dans l'ordre, ou à compléter ;
//   octaveCoiffe : Octave, et le chapeau qu'on lui met ; telephone : le téléphone pour de faux ;
//   montrerTelephone, essayage : les deux scènes (rien n'est noté).
import { CHAPEAU, CHAPEAUX, Maj, nomDe } from "../metiers";
import { calque, imgHTML } from "../design/dessins";
import { mouvementReduit } from "../design/marionnette";
import type { ScenePartie } from "../host";
import { imageImagier } from "../imagier";
import { imgImagier } from "../lexique";
import { sfx } from "../services";
import { glow, h, icon, sleep } from "../ui";
import { recouverte } from "./corps_scene";
import { voler } from "./poser";
import { aide, partie, pause, type Etape } from "./scenes_communes";

/** Une image : un dessin des métiers (« truelle »), d'une autre activité (« volcan/roue »), ou un emoji de l'imagier. */
export function dessinMetier(art: string, cls = ""): string {
  const im = imageImagier(art);
  if (im) return imgImagier(im.fichier).replace("<img ", `<img class="${cls}" `);
  return imgHTML(art.includes("/") ? art : `metiers/${art}`, cls);
}
/** Un personnage en pied, à la même échelle que les autres (son cadre entier). */
export const persoHTML = (p: string) => `<span class="me-perso">${calque(`metiers/${p}`)}</span>`;
const image = (html: string) => `<span class="me-image">${html}</span>`;
const etiquette = (t: string) => `<span class="lab">${t}</span>`;

// ---------- Les cartes ----------
export interface Carte { id: string; html: string; nom: string }
/** Des cartes à toucher : l'image, et son nom dessous (l'hôte le lit après la question). */
export function cartes(cls: string, l: readonly Carte[], choisir: (id: string, b: HTMLElement) => void): HTMLElement {
  return h("div", { class: `me-cartes n${l.length} ${cls}` }, ...l.map((x) => {
    const b = h("button", { type: "button", class: "card me-carte", "data-t": x.id, "aria-label": x.nom, html: x.html + etiquette(x.nom) });
    b.addEventListener("click", () => choisir(x.id, b));
    return b;
  }));
}
export const carteGens = (p: string): Carte => ({ id: p, html: persoHTML(p), nom: Maj(nomDe(p)) });
export const carteImage = (id: string, art: string, nom: string): Carte => ({ id, html: image(art.startsWith("<") ? art : dessinMetier(art)), nom });
/** Ce dont parle la question, en grand : un personnage, un outil, une situation. */
export const modele = (html: string, nom: string, cls = "") => h("div", { class: `me-modele ${cls}`, role: "img", "aria-label": nom, html });

// ---------- Chacun le sien : des pièces à poser sur trois places ----------
export interface Chacun { el: HTMLElement; pieces: () => HTMLElement[]; places: () => HTMLElement[]; place: (id: string) => HTMLElement; piece: (id: string) => HTMLElement; donner: (piece: string, place: string) => Promise<void> }
export function chacun(o: { sorte: "rendre" | "ramener"; pieces: readonly Carte[]; places: readonly Carte[] }): Chacun {
  const pieces = o.pieces.map((x) => h("button", { type: "button", class: "card ct-piece me-piece", "data-piece": x.id, "aria-label": x.nom, html: x.html }));
  const places = o.places.map((x) => h("button", { type: "button", class: "card me-place", "data-place": x.id, "data-bin": x.id, "aria-label": x.nom, html: `${x.html}<span class="me-recu" aria-hidden="true"></span>${etiquette(x.nom)}` }));
  const el = h("div", { class: `me-chacun me-${o.sorte}` }, h("div", { class: "me-reserve", role: "group", "aria-label": o.sorte === "rendre" ? "Les objets à rendre" : "Ceux qui partent au travail" }, ...pieces), h("div", { class: "me-places" }, ...places));
  const piece = (id: string) => pieces.find((p) => p.dataset.piece === id)!, place = (id: string) => places.find((p) => p.dataset.place === id)!;
  return {
    el, piece, place, pieces: () => pieces.filter((p) => !p.classList.contains("ct-partie")), places: () => places.filter((p) => !p.classList.contains("ct-pleine")),
    async donner(id, ou) {
      const p = piece(id), l = place(ou), recu = l.querySelector<HTMLElement>(".me-recu")!;
      // (la place est prise tout de suite : une autre pièce peut partir pendant que celle-ci vole)
      l.classList.add("ct-pleine"); l.classList.remove("ct-visee"); p.classList.add("ct-partie"); p.setAttribute("aria-hidden", "true"); p.tabIndex = -1; glow(p, false); glow(l, false);
      await voler(p, recu, p.innerHTML);
      recu.innerHTML = p.innerHTML; l.setAttribute("aria-label", `${l.getAttribute("aria-label")} : ${p.getAttribute("aria-label")}`);
    },
  };
}

// ---------- Une histoire en images ----------
export interface Frise { el: HTMLElement; pieces: () => HTMLElement[]; places: () => HTMLElement[]; cases: HTMLElement[]; poser: (art: string, k: number) => Promise<void> }
const FLECHE = `<span class="me-fleche" aria-hidden="true">${icon("arrow", "#2E8C66", 3)}</span>`;
/** La frise, en haut, et les images à poser, en bas. donnees : les images déjà en place (null : une place vide). */
export function frise(o: { donnees: readonly (string | null)[]; images: readonly string[]; dit: (art: string) => string; toucher?: (art: string) => void }): Frise {
  const pleine = (c: HTMLElement, art: string, k: number) => { c.classList.add("ct-pleine"); c.innerHTML = `${image(dessinMetier(art))}<span class="me-rang">${k + 1}</span>`; c.setAttribute("aria-label", `Image ${k + 1} : ${o.dit(art)}`); };
  const cases = o.donnees.map((art, k) => {
    const c = h("button", { type: "button", class: "me-case", "data-place": String(k), "aria-label": `Image ${k + 1}, vide`, html: `<span class="me-rang">${k + 1}</span>` });
    if (art) { pleine(c, art, k); c.classList.add("me-donnee"); }
    c.addEventListener("click", () => { const a = c.dataset.art; if (a) o.toucher?.(a); });
    if (art) c.dataset.art = art;
    return c;
  });
  const pieces = o.images.map((art) => h("button", { type: "button", class: "card ct-piece me-vignette", "data-t": art, "data-say": o.dit(art), "aria-label": o.dit(art), html: image(dessinMetier(art)) }));
  const rang = h("div", { class: `me-frise n${cases.length}`, role: "group", "aria-label": "L'histoire, dans l'ordre" });
  cases.forEach((c, k) => { if (k) rang.insertAdjacentHTML("beforeend", FLECHE); rang.append(c); });
  const el = h("div", { class: "me-histoire" }, rang, h("div", { class: `me-reserve n${pieces.length}`, role: "group", "aria-label": "Les images" }, ...pieces));
  return {
    el, cases, pieces: () => pieces.filter((p) => !p.classList.contains("ct-partie")), places: () => cases.filter((c) => !c.classList.contains("ct-pleine")),
    async poser(art, k) {
      const p = pieces.find((x) => x.dataset.t === art)!, c = cases[k];
      c.classList.add("ct-pleine"); c.dataset.art = art; p.classList.add("ct-partie"); p.setAttribute("aria-hidden", "true"); p.tabIndex = -1; glow(p, false); glow(c, false);
      await voler(p, c, p.innerHTML);
      pleine(c, art, k);
    },
  };
}
/** L'histoire est finie : ses images sautent l'une après l'autre. */
export function vagueImages(els: readonly HTMLElement[]): Promise<void> {
  if (mouvementReduit()) return Promise.resolve();
  els.forEach((e, i) => e.animate?.([{ transform: "none" }, { transform: "translateY(-10%) scale(1.04)" }, { transform: "none" }], { duration: 380, delay: 140 * i, easing: "ease-out" }));
  return sleep(380 + 140 * els.length);
}

// ---------- Octave et ses chapeaux ----------
export interface Coiffe { el: HTMLElement; mettre: (chapeau: string, de?: HTMLElement) => Promise<void> }
/** Octave en grand, tête nue ; `mettre` pose un chapeau sur sa tête (l'image change : le chapeau est peint avec lui). */
export function octaveCoiffe(): Coiffe {
  const el = h("div", { class: "me-octave", role: "img", "aria-label": "Octave", "data-sans-hote": "", html: calque("metiers/octave-nu") });
  return {
    el,
    async mettre(id, de) {
      const tete = h("span", { class: "me-tete", "aria-hidden": "true" });
      el.append(tete);
      if (de) await voler(de.querySelector<HTMLElement>(".me-image") ?? de, tete, undefined, 420);
      tete.remove();
      el.innerHTML = calque(`metiers/octave-${id}`); el.setAttribute("aria-label", `Octave, avec ${CHAPEAU[id].nom}`);
      if (!mouvementReduit()) el.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.05,.96)" }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" });
    },
  };
}
export const carteChapeau = (id: string): Carte => carteImage(id, `chapeau-${id}`, Maj(CHAPEAU[id].nom));

// ---------- Le téléphone pour de faux ----------
export interface Telephone { el: HTMLElement; touche: (n: string) => HTMLElement; ecrire: (n: string) => void }
/** Le clavier, et l'écran où s'écrit le numéro. montre : le numéro est écrit en pâle, à suivre ; sinon, seulement des traits. */
export function telephone(numero: string, montre: boolean, appuyer: (n: string, b: HTMLElement) => void): Telephone {
  const chiffres = Array.from(numero).map((n) => h("span", { class: "me-chiffre" }, montre ? n : "")), ecran = h("div", { class: "me-ecran", role: "status", "aria-label": "Le numéro composé" }, ...chiffres);
  let fait = 0;
  const touches = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((n) => {
    const b = h("button", { type: "button", class: "me-touche", "data-n": n, "aria-label": n }, n);
    b.addEventListener("click", () => appuyer(n, b));
    return b;
  });
  const el = h("div", { class: "me-telephone", role: "group", "aria-label": "Le téléphone pour de faux" }, ecran, h("div", { class: "me-clavier" }, ...touches));
  return { el, touche: (n) => touches.find((t) => t.dataset.n === n)!, ecrire(n) { const c = chiffres[fait++]; if (c) { c.textContent = n; c.classList.add("me-ecrit"); } } };
}

// ---------- Avant la première question sur les secours : le téléphone d'Octave ----------
type Dire = (t: string) => Promise<void>;
export const TELEPHONE = {
  texte: "Voici le téléphone d'Octave. C'est un jouet, pour apprendre. Touche-le.",
  vrai: "Avec un vrai téléphone, on appelle les secours seulement si c'est grave.",
  adulte: "Et si un adulte est là, on le prévient d'abord.",
  touche: "Touche le téléphone d'Octave.",
};
export function montrerTelephone(dire: Dire): ScenePartie {
  let finir: () => void = () => {}, fini = false, touche = false;
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const b = h("button", { type: "button", class: "me-jouet", "aria-label": "Le téléphone d'Octave", html: image(dessinMetier("telephone_jouet")) });
  const el = h("div", { class: "me-montrer" }, b);
  async function sonner() {
    if (touche || fini) return;
    touche = true; glow(b, false); sfx.tap();
    if (!mouvementReduit()) b.animate?.([0, -7, 7, -5, 5, 0].map((a) => ({ transform: `rotate(${a}deg)` })), { duration: 420, easing: "ease-out" });
    for (const t of [TELEPHONE.vrai, TELEPHONE.adulte]) { await dire(t); if (!el.isConnected || fini) return; if (recouverte(el)) { touche = false; return; } }
    finir();
  }
  b.addEventListener("click", () => void sonner());
  const etape: Etape = { texte: TELEPHONE.texte, indice: (k) => { glow(b); return k < 4 ? TELEPHONE.touche : aide(dire, el, TELEPHONE.touche, sonner); } };
  const scene = partie("telephone", el, "apprenez-lui votre adresse, et le nom de famille : les secours les demandent en premier.", fin, () => etape);
  scene.reprendre = () => { if (!fini) { touche = false; void sonner(); } };
  return scene;
}

// ---------- À la fin d'une partie : Octave essaie un chapeau ----------
export const ESSAYAGE = {
  texte: "Le travail est fini ! Octave veut se déguiser. Choisis un chapeau pour lui.",
  encore: "Et un autre ?", touche: "Touche un chapeau.", fin: "Merci ! Octave est prêt pour demain.",
};
/** Trois chapeaux : l'enfant en pose un, puis un autre s'il veut. Rien n'est noté. */
export function essayage(dire: Dire, melange: <T>(l: readonly T[]) => T[]): ScenePartie {
  let finir: () => void = () => {}, fini = false, occupe = false, essais = 0, porte = "";
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const o = octaveCoiffe(), trois = melange(CHAPEAUX.map((c) => c.id)).slice(0, 3);
  const suite = h("button", { type: "button", class: "round ok es-suite me-suite", "aria-label": "C'est bien comme ça", html: icon("arrow", "#fff", 3) });
  const row = cartes("me-chapeaux", trois.map(carteChapeau), (id, b) => void mettre(id, b));
  const el = h("div", { class: "me-coiffer" }, o.el, h("div", { class: "me-essais" }, row, suite));
  const boutons = Array.from(row.querySelectorAll<HTMLElement>("[data-t]"));
  suite.addEventListener("click", () => { sfx.tap(); finir(); });
  async function mettre(id: string, b: HTMLElement) {
    if (occupe || fini) return;
    occupe = true; essais++; sfx.tap(); boutons.forEach((x) => glow(x, false));
    await o.mettre(id, b);
    if (fini || !el.isConnected) return;
    occupe = false; porte = id;
    await commenter(id);
  }
  /** Pourquoi on porte ce chapeau ; puis un autre, ou la fin. */
  async function commenter(id: string) {
    const moi = essais;
    await dire(CHAPEAU[id].why);
    if (fini || !el.isConnected || moi !== essais || recouverte(el)) return;
    if (essais >= 3) { await dire(ESSAYAGE.fin); if (!recouverte(el)) { await pause(300); finir(); } } else await dire(ESSAYAGE.encore);
  }
  const etape: Etape = { get texte() { return essais ? ESSAYAGE.encore : ESSAYAGE.texte; }, indice: (k) => { glow(boutons[essais % 3]); return k < 4 ? ESSAYAGE.touche : aide(dire, el, ESSAYAGE.touche, async () => { if (!essais) await mettre(trois[0], boutons[0]); finir(); }); } };
  const scene = partie("essayage", el, "demandez-lui : « et toi, quel métier voudrais-tu essayer, juste une journée ? »", fin, () => etape);
  // la fenêtre « Revenir à la carte ? » a coupé Octave : il reprend, et la scène peut finir
  scene.reprendre = () => { if (!fini && !occupe && porte) void commenter(porte); };
  return scene;
}

const u = (n: number, min = 0) => (min ? `max(${min}px,calc(var(--u) * ${n}))` : `calc(var(--u) * ${n})`);
export const METIERS_SCENE_CSS = `
.me-colonne{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:${u(14, 8)}}
.me-cote{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(44, 14)}}
.me-cartes{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:${u(20, 10)}}
.me-carte{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:${u(6, 3)};width:${u(230, 112)};padding:${u(12, 6)} ${u(8, 4)}}
.me-carte .lab,.me-place .lab{font-size:max(14px,calc(var(--u) * 23));line-height:1.12;font-weight:700;color:var(--encre);text-align:center;text-wrap:balance}
.me-carte.hasay .lab{padding:0 ${u(4)}}
.me-image{display:flex;align-items:center;justify-content:center;width:100%;pointer-events:none}
.me-image img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.me-perso{position:relative;display:block;aspect-ratio:300/440;height:100%;pointer-events:none}
.me-gens .me-carte{width:${u(246, 116)}}
.me-gens .me-perso{height:${u(330, 168)}}
.me-gens.n4 .me-carte{width:${u(232, 112)}}
.me-objets .me-image{height:${u(148, 76)}}
.me-lieux .me-carte{width:${u(250, 118)}}
.me-lieux .me-image{height:${u(186, 92)}}
.me-gestes .me-carte{width:${u(290, 132)}}
.me-gestes .me-image{height:${u(230, 116)}}
.me-gestes .lab{font-size:max(15px,calc(var(--u) * 25))}
.me-place.hasay .me-perso{margin-top:${u(6, 3)}}
.me-modele{position:relative;flex:none;display:flex;align-items:center;justify-content:center}
.me-modele .me-perso{height:${u(280, 140)}}
.me-modele .me-image{width:${u(214, 108)};height:${u(214, 108)}}
.me-cote .me-modele .me-perso{height:${u(410, 190)}}
.me-cote .me-modele .me-image{width:${u(250, 120)};height:${u(250, 120)}}
.me-cote .me-situation .me-image{width:${u(330, 160)};height:${u(290, 140)}}
.me-cote>.me-cartes{flex:none}
.me-cote>.me-gens{flex-wrap:nowrap;gap:${u(16, 8)}}
.me-cote>.me-gens.n4 .me-carte{width:${u(190, 100)}}
.me-cote>.me-gens.n4 .me-perso{height:${u(256, 128)}}
.me-cote>.me-gens.n3 .me-carte{width:${u(214, 108)}}
.me-cote>.me-gens.n3 .me-perso{height:${u(290, 146)}}
.me-cote>.me-objets.n4{width:${u(500, 250)}}
.me-cote>.me-lieux.n4{width:${u(540, 264)}}
.me-cote>.me-objets.n3 .me-carte{width:${u(216, 108)}}
.me-cote>.me-lieux.n3 .me-carte{width:${u(228, 110)}}
.me-carte.right .lab{color:var(--encre)}

.me-chacun{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:${u(14, 8)}}
.me-reserve{display:flex;justify-content:center;align-items:center;gap:${u(28, 12)}}
.me-piece{position:relative;display:flex;align-items:center;justify-content:center;width:${u(150, 86)};height:${u(150, 86)};padding:${u(12, 6)}}
.me-ramener .me-piece{height:${u(236, 122)};width:${u(176, 92)};padding:${u(8, 4)}}
.me-piece .me-perso,.me-piece .me-image,.me-recu .me-image{height:100%}
.me-piece.ct-partie,.me-vignette.ct-partie{visibility:hidden}
.me-places{display:flex;justify-content:center;gap:${u(26, 10)}}
.me-place{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:${u(6, 3)};width:${u(300, 112)};padding:${u(12, 6)} ${u(8, 4)};cursor:pointer}
.me-rendre .me-place .me-perso{height:${u(290, 150)};margin-right:${u(56, 0)}}
.me-ramener .me-place .me-image{height:${u(196, 92)}}
.me-recu{position:absolute;display:flex;align-items:center;justify-content:center;pointer-events:none}
.me-rendre .me-recu{right:${u(12, 4)};bottom:${u(52, 30)};width:${u(118, 50)};height:${u(118, 50)}}
.me-ramener .me-recu{right:${u(20, 4)};bottom:${u(40, 26)};width:${u(104, 46)};height:${u(150, 68)}}
.me-rendre .me-place:not(.ct-pleine) .me-recu{box-sizing:border-box;border:max(3px,calc(var(--u) * 4)) dashed #7FC4A6;border-radius:50%;background:rgba(255,253,248,.72)}
.me-recu .me-perso{height:100%}
.me-place.ct-dessous,.me-place.ct-visee{border-color:#B87300;box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(255,193,69,.5)}
.me-chacun .ct-piece.ct-choisie,.me-histoire .ct-piece.ct-choisie{border-color:#2E8C66;box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(79,174,106,.42)}

.me-histoire{flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:${u(16, 8)}}
.me-frise{display:flex;align-items:center;justify-content:center;gap:${u(10, 4)}}
.me-case{position:relative;flex:none;width:${u(230, 104)};height:${u(230, 104)};box-sizing:border-box;padding:${u(14, 7)};border:max(3px,calc(var(--u) * 4)) dashed #7FC4A6;border-radius:${u(28, 16)};background:rgba(255,253,248,.72);cursor:pointer;-webkit-tap-highlight-color:transparent}
.me-frise.n4 .me-case{width:${u(214, 78)};height:${u(214, 78)}}
.me-case .me-image,.me-vignette .me-image{height:100%}
.me-case.ct-pleine{border-style:solid;border-color:#BFE3D2;background:#FFFDF8}
.me-case.ct-dessous,.me-case.ct-visee{border-style:solid;border-color:#B87300;background:#FFF6DC}
.me-case.glow{animation:none;border-style:solid;border-color:#B87300;background:#FFF1C6;box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(255,193,69,.6)}
.me-rang{position:absolute;left:${u(-6, 3)};top:${u(-8, 4)};min-width:${u(42, 26)};height:${u(42, 26)};box-sizing:border-box;padding:0 ${u(6, 3)};display:flex;align-items:center;justify-content:center;border-radius:999px;background:#2E8C66;color:#fff;font-weight:800;font-size:max(15px,calc(var(--u) * 25));pointer-events:none}
.me-fleche{flex:none;display:flex;width:${u(44, 18)};height:${u(44, 18)}}
.me-fleche svg{width:100%;height:100%}
.me-vignette{width:${u(196, 100)};height:${u(196, 100)};padding:${u(12, 6)}}
.me-histoire .me-reserve{flex-wrap:wrap;gap:${u(20, 10)}}

.me-coiffer{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(40, 12)}}
.me-octave{position:relative;flex:none;width:${u(440, 220)};aspect-ratio:300/330;pointer-events:none}
.me-tete{position:absolute;left:24%;top:2%;width:52%;height:36%}
.me-essais{display:flex;flex-direction:column;align-items:center;gap:${u(20, 10)}}
.me-chapeaux .me-carte{width:${u(196, 108)}}
.me-chapeaux .me-image{height:${u(126, 68)}}
.me-chapeaux.n4{max-width:${u(460, 240)}}

.me-telephone{flex:none;display:flex;flex-direction:column;align-items:center;gap:${u(14, 8)};padding:${u(18, 10)};border-radius:${u(40, 24)};background:linear-gradient(180deg,#FFD87A,#F8BE48);box-shadow:var(--ombre-posee)}
.me-ecran{display:flex;align-items:center;justify-content:center;gap:${u(14, 8)};width:100%;height:${u(86, 58)};box-sizing:border-box;border-radius:${u(20, 12)};background:#FFFDF8;border:max(2px,calc(var(--u) * 3)) solid #B87300}
.me-chiffre{min-width:${u(44, 28)};height:${u(58, 40)};display:flex;align-items:center;justify-content:center;border-bottom:max(3px,calc(var(--u) * 4)) solid #A9B0C0;font-size:max(28px,calc(var(--u) * 48));font-weight:800;line-height:1;color:#666E83}
.me-chiffre.me-ecrit{color:var(--encre);border-color:#2E8C66}
.me-clavier{display:grid;grid-template-columns:repeat(3,auto);justify-content:center;gap:${u(12, 8)}}
.me-touche{width:${u(104, 80)};height:${u(84, 78)};border:none;border-radius:${u(22, 14)};background:#FFFDF8;box-shadow:0 max(3px,calc(var(--u) * 5)) 0 #C98A1E;font:inherit;font-size:max(28px,calc(var(--u) * 44));font-weight:800;color:var(--encre);cursor:pointer;-webkit-tap-highlight-color:transparent}
.me-touche[data-n="0"]{grid-column:2}
.me-touche:active{transform:translateY(max(2px,calc(var(--u) * 3)));box-shadow:0 max(1px,calc(var(--u) * 2)) 0 #C98A1E}
.me-touche.glow{animation:none;background:#FFF1C6;box-shadow:0 max(3px,calc(var(--u) * 5)) 0 #C98A1E,0 0 0 max(4px,calc(var(--u) * 6)) rgba(255,255,255,.9),0 0 0 max(7px,calc(var(--u) * 11)) #B87300}
.me-montrer{flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center}
.me-jouet{width:${u(400, 220)};height:${u(400, 220)};padding:0;border:none;background:none;border-radius:${u(60, 34)};cursor:pointer;-webkit-tap-highlight-color:transparent}
.me-jouet .me-image{height:100%}
@media (orientation:portrait){
.me-cote,.me-coiffer{flex-direction:column;gap:${u(26, 12)}}
.me-cote .me-modele .me-perso{height:${u(360, 180)}}
.me-cote .me-situation .me-image{width:${u(400, 190)};height:${u(290, 140)}}
.me-cote>.me-gens{flex-wrap:wrap}
.me-gens.n4,.me-lieux.n4,.me-objets.n4,.me-cote>.me-gens.n4,.me-cote>.me-lieux.n4,.me-cote>.me-objets.n4{width:${u(560, 300)}}
.me-gens.n4 .me-carte,.me-lieux.n4 .me-carte,.me-objets.n4 .me-carte,.me-cote>.me-gens.n4 .me-carte{width:${u(262, 136)}}
.me-cote>.me-gens.n4 .me-perso{height:${u(270, 134)}}
.me-cote>.me-gens.n3,.me-cote>.me-objets.n3,.me-cote>.me-lieux.n3{flex-wrap:nowrap;gap:${u(14, 8)}}
.me-cote>.me-gens.n3 .me-carte,.me-cote>.me-objets.n3 .me-carte,.me-cote>.me-lieux.n3 .me-carte{width:${u(244, 108)}}
.me-cote>.me-gens.n3 .me-perso{height:${u(340, 160)}}
.me-place{width:${u(258, 108)}}
.me-frise.n3 .me-case{width:${u(214, 100)};height:${u(214, 100)}}
.me-frise.n4{gap:${u(4, 2)}}
.me-frise.n4 .me-case{width:${u(178, 80)};height:${u(178, 80)}}
.me-frise.n4 .me-fleche{width:${u(24, 10)};height:${u(24, 10)}}
.me-histoire .me-reserve.n4{gap:${u(16, 8)}}
.me-histoire .me-reserve.n4 .me-vignette{width:${u(180, 82)};height:${u(180, 82)}}
}
`;
