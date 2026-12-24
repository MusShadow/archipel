// Ce que l'enfant voit dans les défis de Basile (livraison 6, lot 6) :
//   bacs : des récipients dont le contenu passe de l'un à l'autre, au doigt (la réserve, les deux paniers, les assiettes) ;
//   maison : le nombre sur le toit, une façon de le faire à chaque étage ;
//   chapeau, coccinelle : ce qui est caché, et qui se découvre ;
//   tableau : une petite histoire, avec ses objets (il en arrive, il en part, on partage), sous une nappe quand on calcule sans eux ;
//   visiteMaison, cueillette : les scènes (rien n'est noté).
import { HISTOIRE, OBJETS, Maj, compte, type Objet } from "../defis";
import { calque, imgHTML } from "../design/dessins";
import { mouvementReduit } from "../design/marionnette";
import type { ScenePartie } from "../host";
import { sfx } from "../services";
import { glow, h, icon, medallion, sleep } from "../ui";
import { dessin, vague } from "./cassetetes_scene";
import { placeSous, voler } from "./poser";
import { aide, partie, pause, type Etape } from "./scenes_communes";

const pc = (n: number) => `${Math.round(n * 10000) / 100}%`;
export const imageDe = (o: Objet) => dessin(o.image);
/** Un nombre et autant de points, par rangées de cinq : l'enfant qui ne lit pas encore bien les chiffres les compte. Quand un des nombres
 *  dépasse 10, aucun n'a de points (la carte sans points se remarquerait) : ils sont lus après la question. */
export const lireNombre = (n: number) => `Le ${n}.`;
export const points = (n: number, cls = "") => `<span class="df-points ${cls}" data-n="${n}" aria-hidden="true">${"<i></i>".repeat(Math.max(0, Math.min(10, n)))}</span>`;
export function carteNombre(n: number, choisir: (n: number, b: HTMLElement) => void, grands = false): HTMLElement {
  const b = h("button", { type: "button", class: "card df-nombre", "data-t": String(n), "aria-label": String(n), ...(grands ? { "data-say": lireNombre(n) } : {}), html: `<b>${n}</b>${grands ? "" : points(n)}` });
  b.addEventListener("click", () => choisir(n, b));
  return b;
}
export const cartesNombres = (l: readonly number[], choisir: (n: number, b: HTMLElement) => void) => h("div", { class: "df-nombres" }, ...l.map((n) => carteNombre(n, choisir, l.some((x) => x > 10))));

// ---------- Les récipients ----------
export interface Bac {
  el: HTMLElement; /** où se posent les objets */ dedans: HTMLElement; n: number;
  /** la réserve : on y prend toujours */ sansFin?: boolean; max?: number;
  /** ce que lit VoiceOver */ nom: (n: number) => string;
}
export interface Bacs { comptes: () => number[]; /** muet : sans bruit (plusieurs à la fois) */ bouger: (de: number, vers: number, depuis?: HTMLElement, muet?: boolean) => boolean; objets: (k: number) => HTMLElement[] }
const BOUGE = 8, TOUT_PRES = 34, MAIN_POSEE = 400;
/** On glisse un objet d'un récipient à l'autre ; toucher un récipient fait le geste le plus simple (`toucher` : d'où, vers où). */
export function bacs(racine: HTMLElement, o: { bacs: readonly Bac[]; html: string; toucher: (k: number, comptes: number[]) => readonly [number, number] | null; change?: (de: number, vers: number) => void; actif: () => boolean }): Bacs {
  const { bacs: l } = o, objets = (k: number) => Array.from(l[k].dedans.querySelectorAll<HTMLElement>(".df-objet"));
  const fruit = () => h("span", { class: "df-objet", html: o.html });
  const nommer = () => l.forEach((b) => b.el.setAttribute("aria-label", b.nom(b.n)));
  l.forEach((b) => b.dedans.append(...Array.from({ length: b.sansFin ? 1 : b.n }, fruit))); nommer();
  function bouger(de: number, vers: number, depuis?: HTMLElement, muet = false): boolean {
    const A = l[de], B = l[vers];
    if (de === vers || (!A.sansFin && A.n < 1) || (B.max !== undefined && B.n >= B.max && !B.sansFin)) return false;
    const src = depuis ?? objets(de).pop();
    if (!A.sansFin) { A.n--; }
    let nouveau: HTMLElement | null = null;
    if (!B.sansFin) { B.n++; nouveau = fruit(); B.dedans.append(nouveau); }
    // il vole jusqu'à sa place : on ne le voit deux fois à aucun moment
    if (src && !depuis) { const n = nouveau; n?.classList.add("df-vient"); void voler(src, n ?? B.dedans, o.html, 300).then(() => n?.classList.remove("df-vient")); }
    if (!A.sansFin) src?.remove();
    if (!muet) sfx.tap(); nommer(); o.change?.(de, vers);
    return true;
  }
  const toucher = (k: number) => { if (!racine.isConnected || !o.actif()) return; const m = o.toucher(k, l.map((b) => b.n)); if (m) bouger(m[0], m[1]); };
  /** ce que tient un doigt : depuis quand, jusqu'où il est allé */
  interface Tenue { t: number; loin: number; laissee: boolean; lacher: () => void }
  let tenue: Tenue | null = null, leve = { t: -1e9, k: -1 };
  racine.addEventListener("pointerdown", (e0) => {
    const e = e0 as PointerEvent, k = l.findIndex((b) => b.el.contains(e.target as Node));
    if (k < 0 || e.button > 0 || !o.actif()) return;
    // un autre doigt promène déjà un fruit : il finit d'abord. Une main posée là, qui n'a presque pas bougé, laisse la place
    if (tenue) { if (tenue.loin >= TOUT_PRES || e.timeStamp - tenue.t < MAIN_POSEE) return; tenue.lacher(); }
    e.preventDefault();
    const pid = e.pointerId, x0 = e.clientX, y0 = e.clientY;
    // l'objet le plus proche du doigt
    const proche = objets(k).map((x) => { const r = x.getBoundingClientRect(); return { x, r, d: Math.hypot(r.left + r.width / 2 - x0, r.top + r.height / 2 - y0) }; }).sort((a, b) => a.d - b.d)[0];
    let fantome: HTMLElement | null = null, sur: HTMLElement | null = null;
    const survoler = (z: HTMLElement | null) => { if (z === sur) return; sur?.classList.remove("ct-dessous"); sur = z; sur?.classList.add("ct-dessous"); };
    const reposer = () => { survoler(null); fantome?.remove(); fantome = null; proche?.x.classList.remove("ct-prise"); };
    const moi: Tenue = (tenue = { t: e.timeStamp, loin: 0, laissee: false, lacher: () => { moi.laissee = true; reposer(); } });
    const bouge = (ev: PointerEvent) => {
      if (ev.pointerId !== pid || moi.laissee) return;
      moi.loin = Math.max(moi.loin, Math.hypot(ev.clientX - x0, ev.clientY - y0));
      if (!proche) return;
      const cote = Math.max(64, proche.r.width) * 1.15;
      if (!fantome) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < BOUGE) return;
        fantome = h("span", { class: "tghost ct-vol", html: o.html, style: `width:${cote}px;height:${cote}px` });
        document.body.append(fantome); if (!l[k].sansFin) proche.x.classList.add("ct-prise");
      }
      fantome.style.left = `${ev.clientX - cote / 2}px`; fantome.style.top = `${ev.clientY - cote / 2}px`;
      survoler(placeSous(l.filter((_, i) => i !== k).map((b) => b.el), ev.clientX, ev.clientY));
    };
    const fin = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return;
      for (const [t, f] of ecoutes) window.removeEventListener(t, f as EventListener);
      if (tenue === moi) tenue = null;
      const z = sur, glisse = !!fantome;
      reposer(); leve = { t: ev.timeStamp, k };
      if (moi.laissee || ev.type === "pointercancel" || !o.actif() || !racine.isConnected) return;
      const vers = z ? l.findIndex((b) => b.el === z) : -1;
      // (l'aide a pu ranger ce fruit-là pendant qu'on le tenait : il n'est plus à prendre)
      if (glisse && vers >= 0) { if (l[k].sansFin || proche.x.parentElement === l[k].dedans) bouger(k, vers, proche.x); return; }
      // (allé plus loin, puis reposé où il était : l'enfant a changé d'avis)
      if (moi.loin < TOUT_PRES) toucher(k);
    };
    const ecoutes: [string, (ev: PointerEvent) => void][] = [["pointermove", bouge], ["pointerup", fin], ["pointercancel", fin]];
    for (const [t, f] of ecoutes) window.addEventListener(t, f as EventListener);
  });
  // le clic qui suit le doigt ne compte pas deux fois ; seul, il vient du clavier ou de VoiceOver
  racine.addEventListener("click", (e) => { const k = l.findIndex((b) => b.el.contains(e.target as Node)); if (k >= 0 && !(leve.k === k && e.timeStamp - leve.t < 450)) toucher(k); });
  return { comptes: () => l.map((b) => b.n), bouger, objets };
}

/** Un panier d'osier, vu d'en haut, son linge bleu ou orange : dix places, deux rangs de cinq. */
export type Couleur = "bleu" | "orange";
export function panier(c: Couleur, o: { bouton?: boolean; cls?: string; attrs?: Record<string, string> } = {}): { el: HTMLElement; dedans: HTMLElement } {
  const dedans = h("span", { class: "df-dedans" });
  return { el: h(o.bouton ? "button" : "span", { ...(o.bouton ? { type: "button" } : {}), class: `df-panier df-${c} ${o.cls ?? ""}`, ...o.attrs }, h("span", { class: "df-image", "aria-hidden": "true", html: imgHTML(`defis/panier-${c}`) }), dedans), dedans };
}
/** Des fruits posés au hasard dans les dix places : la longueur du rang ne dit pas combien il y en a. */
export function eparpiller(dedans: HTMLElement, n: number, html: string, places: readonly number[]) {
  dedans.append(...places.slice(0, n).map((p) => h("span", { class: "df-objet", html, style: `grid-area:${Math.floor(p / 5) + 1}/${(p % 5) + 1}` })));
}

// ---------- La maison d'un nombre ----------
export interface VueMaison { el: HTMLElement; fenetre: (etage: number, cote: 0 | 1) => HTMLElement; ecrire: (etage: number, a: number | null, b: number | null) => void }
const CADRE = [480, 640] as const, ETAGES = [236, 368, 500], FENETRES = [144, 336];
export function maison(n: number): VueMaison {
  const fenetres = ETAGES.map((y) => FENETRES.map((x, k) => h("span", { class: `df-fenetre ${k ? "df-orange" : "df-bleu"}`, style: `left:${pc((x - 75) / CADRE[0])};top:${pc((y - 47) / CADRE[1])}` })));
  const el = h("div", { class: "df-maison", role: "group", "aria-label": `La maison du ${n}` }, h("span", { class: "df-image", "aria-hidden": "true", html: calque("defis/maison") }), h("b", { class: "df-toit", "aria-hidden": "true" }, String(n)), ...fenetres.flat());
  const dedans = (x: number | null) => (x === null ? `<b class="df-mystere">?</b>` : `<b>${x}</b>${points(x)}`);
  return {
    el, fenetre: (e, k) => fenetres[e][k],
    ecrire(e, a, b) { [a, b].forEach((x, k) => { const f = fenetres[e][k]; f.innerHTML = dedans(x); f.setAttribute("role", "img"); f.setAttribute("aria-label", x === null ? "Un nombre caché" : String(x)); }); },
  };
}

// ---------- Le chapeau ----------
/** À gauche, ce qu'on voit, par rangées de cinq ; à droite, sous le chapeau, le reste. `lever` : le chapeau se soulève. */
export function chapeau(n: number, vus: number, o: Objet): { el: HTMLElement; ronds: () => void; lever: () => Promise<void> } {
  const un = () => h("span", { class: "df-objet", html: imageDe(o) }), caches = h("span", { class: "df-caches", "aria-hidden": "true", style: `--k:${Math.min(5, n - vus)}` }, ...Array.from({ length: n - vus }, un));
  const chap = h("span", { class: "df-chapeau", role: "img", "aria-label": "Le chapeau de Basile", html: imgHTML("defis/chapeau") });
  const el = h("div", { class: "df-scene-chapeau" },
    h("div", { class: "df-ardoise", role: "img", "aria-label": `${Maj(compte(n, o))} en tout`, html: `${imgHTML("activites/ardoise")}<b>${n}</b>` }),
    h("div", { class: "df-table" }, h("span", { class: "df-vus", role: "img", "aria-label": Maj(compte(vus, o)), style: `--k:${Math.min(5, vus)}` }, ...Array.from({ length: vus }, un)), h("span", { class: "df-dessous" }, caches, chap)));
  return {
    el, ronds: () => { if (!chap.querySelector(".df-ronds")) chap.insertAdjacentHTML("beforeend", points(n - vus, "df-ronds")); },
    async lever() { el.classList.add("df-leve"); await sleep(mouvementReduit() ? 1 : 420); },
  };
}

// ---------- La coccinelle ----------
/** Où sont les points de l'aile gauche (dans le dessin, 520 × 460) ; l'autre aile est son reflet. */
const AILE: Record<number, readonly (readonly [number, number])[]> = {
  1: [[170, 262]], 2: [[196, 190], [160, 320]], 3: [[208, 172], [150, 258], [206, 350]], 4: [[206, 178], [132, 216], [140, 322], [212, 356]], 5: [[212, 170], [134, 206], [178, 262], [136, 322], [214, 360]],
  6: [[214, 166], [214, 262], [214, 358], [140, 204], [128, 266], [142, 330]], 7: [[218, 162], [222, 232], [222, 300], [212, 368], [148, 196], [132, 262], [146, 330]], 8: [[218, 162], [224, 230], [224, 298], [212, 368], [156, 186], [134, 236], [134, 294], [152, 346]],
  9: [[218, 160], [226, 222], [226, 286], [220, 350], [166, 188], [168, 250], [168, 314], [116, 236], [120, 300]], 10: [[218, 160], [226, 222], [226, 286], [220, 350], [166, 182], [170, 246], [170, 310], [164, 366], [116, 232], [118, 298]],
};
export function coccinelle(n: number): { el: HTMLElement; lever: () => Promise<void> } {
  const r = n > 6 ? 21 : 25, point = (x: number, y: number) => h("i", { style: `left:${pc((x - r) / 520)};top:${pc((y - r) / 460)};width:${pc((2 * r) / 520)};height:${pc((2 * r) / 460)}` });
  const el = h("div", { class: "df-coccinelle", role: "img", "aria-label": `Une coccinelle : ${n} ${n > 1 ? "points" : "point"} sur une aile, l'autre aile sous une feuille` }, h("span", { class: "df-image", html: calque("defis/coccinelle") }),
    ...AILE[n].map(([x, y]) => point(x, y)), ...AILE[n].map(([x, y]) => point(520 - x, y)), h("span", { class: "df-feuille", html: imgHTML("defis/feuille") }));
  return { el, async lever() { el.classList.add("df-leve"); await sleep(mouvementReduit() ? 1 : 420); } };
}

// ---------- Une petite histoire, avec ses objets ----------
export interface Tableau { el: HTMLElement; /** 0 : le début ; 1 : ce qui se passe */ jouer: (k: 0 | 1) => void; /** enlève la nappe */ lever: () => void; partage?: Bacs }
const AMIS = ["mona", "rico", "kiki"] as const;
/** Deux ou trois assiettes, et les bonbons à distribuer : l'enfant peut les partager pour de vrai. */
export function partageur(total: number, amis: readonly string[], o: Objet, actif: () => boolean): { el: HTMLElement; bacs: Bacs } {
  const NOMS: Record<string, string> = { mona: "Mona", rico: "Rico", kiki: "Kiki", basile: "Basile" };
  const tas = panier("bleu", { bouton: true, cls: "df-tas" }), assiettes = amis.map((a) => { const d = h("span", { class: "df-dedans" }); return { a, dedans: d, el: h("button", { type: "button", class: "df-assiette" }, h("span", { class: "df-image", "aria-hidden": "true", html: imgHTML("activites/assiette") }), d) }; });
  const el = h("div", { class: "df-partage" }, tas.el, h("div", { class: "df-assiettes" }, ...assiettes.map((x) => h("div", { class: "df-convive" }, h("span", { class: "df-ami", "aria-hidden": "true", html: medallion(x.a, true) }), x.el))));
  const b = bacs(el, {
    html: imageDe(o), actif,
    bacs: [{ el: tas.el, dedans: tas.dedans, n: total, nom: (n) => `Le panier : ${n ? compte(n, o) : "vide"}` }, ...assiettes.map((x) => ({ el: x.el, dedans: x.dedans, n: 0, nom: (n: number) => `L'assiette de ${NOMS[x.a]} : ${n ? compte(n, o) : "vide"}` }))],
    // toucher une assiette y met un bonbon ; toucher le panier en donne un à celui qui en a le moins
    toucher: (k, c) => { if (!c[0]) return null; if (k) return [0, k]; const p = c.slice(1); return [0, 1 + p.indexOf(Math.min(...p))]; },
  });
  return { el, bacs: b };
}
/** Partage tout, à parts égales, même si l'enfant a commencé autrement : à chaque fois, un de plus pour celui qui en a le moins. */
export function repartir(b: Bacs) {
  for (let k = 0; k < 40; k++) {
    const [reste, ...p] = b.comptes(), min = Math.min(...p), max = Math.max(...p);
    if (!reste && max - min < 2) return;
    b.bouger(reste ? 0 : 1 + p.indexOf(max), 1 + p.indexOf(min), undefined, k > 0);
  }
}
export function tableau(id: string, a: number, b: number, o: { nappe: boolean; actif: () => boolean }): Tableau {
  const s = HISTOIRE[id], x = OBJETS[s.objet], html = imageDe(x), el = h("div", { class: `df-tableau df-${s.sorte} df-h-${id}` });
  const objet = (cls = "", i = 0) => h("span", { class: `df-objet ${cls}`, style: `--i:${i}`, html });
  const nappe = h("span", { class: "df-nappe", role: "img", "aria-label": "Une nappe cache tout", html: `${imgHTML("defis/nappe")}<b>?</b>` });
  let partage: Bacs | undefined;
  if (s.sorte === "partager") { const p = partageur(a, AMIS.slice(0, b), x, () => o.actif() && !el.classList.contains("df-couvert")); el.append(p.el); partage = p.bacs; }
  else if (s.sorte === "paquets") {
    // a paniers (ou a nénuphars), b dans chacun
    el.append(h("div", { class: "df-paquets", "data-a": String(a) }, ...Array.from({ length: a }, () => h("span", { class: "df-paquet" }, h("span", { class: "df-image", "aria-hidden": "true", html: imgHTML(id === "paniers" ? "activites/corbeille" : "activites/nenuphar-0") }), h("span", { class: "df-groupe", "data-n": String(b) }, ...Array.from({ length: b }, () => objet()))))));
  } else if (id === "apporter") {
    el.append(...[["mona", a], ["kiki", b]].map(([ami, n], k) => h("div", { class: `df-convive ${k ? "df-second" : ""}` }, h("span", { class: "df-ami", "aria-hidden": "true", html: medallion(ami as string, true) }), h("span", { class: "df-assiette" }, h("span", { class: "df-image", "aria-hidden": "true", html: imgHTML("activites/assiette") }), h("span", { class: "df-dedans" }, ...Array.from({ length: n as number }, () => objet()))))));
  } else {
    const fond = s.objet === "grenouille" ? "activites/nenuphars-etang-haut" : s.objet === "biscuit" ? "activites/assiette" : "defis/panier-bleu", plus = s.sorte === "ajouter";
    // ce qui arrive vient après ; ce qui part, ce sont les derniers : ils pâlissent à leur place
    const l = Array.from({ length: plus ? a + b : a }, (_, i) => objet(plus ? (i >= a ? "df-arrive" : "") : i >= a - b ? "df-part" : "", plus ? i - a : i - (a - b)));
    if (s.objet === "grenouille") l.forEach((f, i) => f.insertAdjacentHTML("afterbegin", imgHTML(`activites/nenuphar-${i % 3}`, "df-pad")));
    el.append(h("span", { class: `df-plateau df-sur-${fond.split("/")[1]}` }, h("span", { class: "df-image", "aria-hidden": "true", html: imgHTML(fond) }), h("span", { class: "df-dedans" }, ...l)));
  }
  if (o.nappe) { el.append(nappe); el.classList.add("df-couvert"); }
  return { el, partage, jouer: (k) => el.classList.toggle("df-apres", k === 1), lever: () => { el.classList.remove("df-couvert"); el.classList.add("df-apres"); nappe.setAttribute("aria-hidden", "true"); } };
}

// ---------- Les phrases de l'histoire, une fiche chacune ----------
const FLECHE = `<svg class="df-fleche" viewBox="0 0 40 40" aria-hidden="true"><path d="M7 20 H32 M22 10 L32 20 L22 30" fill="none" stroke="#24537F" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export function fichesHistoire(id: string, a: number, b: number, redire: (t: string) => void): HTMLElement {
  const s = HISTOIRE[id], html = imageDe(OBJETS[s.objet]), dit = [...s.dit(a, b), s.question], amis = (n: number) => AMIS.slice(0, n).map((x) => `<span class="df-petit-ami">${medallion(x, true)}</span>`).join("");
  const nombre = (n: number, avec = html) => `<b>${n}</b><span class="df-mini">${avec}</span>`;
  // (la flèche vient avant ce qui arrive, après ce qui part)
  const seconde = s.sorte === "ajouter" ? `${id === "apporter" ? "" : FLECHE}${nombre(b)}` : s.sorte === "enlever" ? `${nombre(b)}${FLECHE}` : s.sorte === "partager" ? `<span class="df-amis">${amis(b)}</span>` : nombre(b);
  const premiere = s.sorte === "paquets" ? nombre(a, imgHTML(id === "paniers" ? "activites/corbeille" : "activites/nenuphar-0")) : nombre(a);
  return h("div", { class: "ct-fiches df-fiches", role: "group", "aria-label": "L'histoire" }, ...dit.map((t, k) => {
    const f = h("button", { type: "button", class: "ct-fiche df-fiche", "data-bin": `phrase-${k}`, "data-say": t, "data-reecouter": "", "aria-label": `Réécouter : ${t}`, html: `<span class="ct-signe">${[premiere, seconde, `<b class="df-mystere">?</b>`][k]}</span>` });
    f.addEventListener("click", () => { sfx.tap(); redire(t); });
    return f;
  }));
}

// ---------- Avant la première maison : ouvrir les volets ----------
type Dire = (t: string) => Promise<void>;
/** « Non, je reste » : si rien n'attend d'être dit, la scène redit ce qu'il faut faire. */
function parole(dire: Dire): { dire: Dire; attend: () => boolean } { let n = 0; return { dire: async (t) => { n++; try { await dire(t); } finally { n--; } }, attend: () => n > 0 }; }
export const VISITE = {
  texte: "Voici la maison du 5. Touche un étage : regarde ce qu'il y a derrière ses fenêtres.",
  etage: (a: number, b: number) => `${a} et ${b}, ça fait ${a + b}.`, encore: "Touche un autre étage.",
  fin: "À chaque étage, ça fait toujours 5. Maintenant, à toi de jouer !", touche: "Touche un étage de la maison.",
};
export const VISITE_ETAGES = [[1, 4], [3, 2], [5, 0]] as const;
export function visiteMaison(dire0: Dire): ScenePartie {
  const { dire, attend } = parole(dire0);
  let finir: () => void = () => {}, fini = false, tour = 0; const vus = new Set<number>();
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; });
  const m = maison(5), etages = VISITE_ETAGES.map((_, k) => h("button", { type: "button", class: "df-etage-bouton", "data-etage": String(k), style: `top:${pc((ETAGES[k] - 62) / CADRE[1])}`, "aria-label": `L'étage ${["du haut", "du milieu", "du bas"][k]}` }));
  m.el.classList.add("df-volets"); m.el.append(...etages);
  VISITE_ETAGES.forEach(([a, b], k) => m.ecrire(k, a, b));
  const suite = h("button", { type: "button", class: "round ok es-suite", "aria-label": "Commencer à jouer", html: icon("arrow", "#fff", 3) }), el = h("div", { class: "df-visite" }, m.el, suite);
  suite.addEventListener("click", () => { sfx.tap(); finir(); });
  // (l'enfant va vite : l'étage suivant s'ouvre tout de suite, et sa phrase remplace celle d'avant. « Revenir à la carte ? » : l'hôte
  // garde la phrase suivante, et l'exercice, jusqu'à ce que la fenêtre se referme)
  async function ouvrir(k: number) {
    if (fini) return;
    const moi = ++tour, [a, b] = VISITE_ETAGES[k], coupee = () => moi !== tour || fini || !el.isConnected;
    sfx.tap(); vus.add(k); etages[k].classList.add("df-ouvert"); glow(etages[k], false); [0, 1].forEach((c) => m.fenetre(k, c as 0 | 1).classList.add("df-ouverte"));
    await dire(VISITE.etage(a, b));
    if (coupee()) return;
    if (vus.size < 3) { await dire(VISITE.encore); return; }
    await dire(VISITE.fin); if (!coupee()) finir();
  }
  etages.forEach((b, k) => b.addEventListener("click", () => void ouvrir(k)));
  const reste = () => etages.findIndex((_, k) => !vus.has(k));
  const etape: Etape = { get texte() { return vus.size === 3 ? VISITE.fin : vus.size ? VISITE.encore : VISITE.texte; }, indice: (k) => { const e = reste(); if (e < 0) return VISITE.fin; if (k > 1) glow(etages[e]); return k < 4 ? VISITE.touche : aide(dire, el, VISITE.touche, () => ouvrir(e)); } };
  const sc = partie("maison", el, "cherchez ensemble toutes les façons de faire 5 avec les doigts de ses deux mains.", fin, () => etape);
  sc.reprendre = () => { if (!fini && !attend()) void dire(vus.size ? VISITE.encore : VISITE.touche); };
  return sc;
}

// ---------- À la fin d'une partie : cueillir les pommes ----------
export const CUEILLETTE = {
  texte: "Voici le pommier de Basile. Touche les pommes, une par une : on les compte !",
  touche: "Touche une pomme.", compte: (n: number) => `${n} !`, fin: "10 pommes ! Le panier de Basile est plein. Merci, et bravo !",
};
/** Où pendent les dix pommes (scripts/illustration/defis.py, POMMES), dans un dessin de 640 × 600. */
export const POMMES = [[150, 210], [232, 128], [338, 92], [446, 142], [506, 232], [220, 268], [318, 206], [410, 262], [300, 326], [468, 336]] as const;
export function cueillette(dire0: Dire): ScenePartie {
  const { dire, attend } = parole(dire0);
  let finir: () => void = () => {}, fini = false, n = 0;
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; r(); } }; }), html = imageDe(OBJETS.pomme), p = panier("bleu", { cls: "df-recolte" });
  const pommes = POMMES.map(([x, y], i) => h("button", { type: "button", class: "df-pomme", "data-pomme": String(i), "aria-label": "Une pomme", style: `left:${pc((x - 34) / 640)};top:${pc((y - 34) / 600)}`, html }));
  const el = h("div", { class: "df-verger" }, h("div", { class: "df-pommier" }, h("span", { class: "df-image", "aria-hidden": "true", html: calque("defis/pommier") }), ...pommes), p.el);
  const reste = () => pommes.filter((b) => !b.classList.contains("ct-partie"));
  async function cueillir(b: HTMLElement) {
    if (fini || b.classList.contains("ct-partie")) return;
    const moi = ++n, place = h("span", { class: "df-objet df-vient", html }); p.dedans.append(place);
    b.classList.add("ct-partie"); b.setAttribute("aria-hidden", "true"); (b as HTMLButtonElement).tabIndex = -1; glow(b, false); sfx.tap();
    void voler(b, place, html, 380).then(() => place.classList.remove("df-vient"));
    if (moi < POMMES.length) { void dire(CUEILLETTE.compte(moi)); return; }
    await pause(400); if (!el.isConnected) { finir(); return; }
    sfx.success(); void vague(Array.from(p.dedans.querySelectorAll<HTMLElement>(".df-objet")));
    await dire(CUEILLETTE.fin); await pause(400); finir();
  }
  pommes.forEach((b) => b.addEventListener("click", () => void cueillir(b)));
  const etape: Etape = { get texte() { return n ? CUEILLETTE.touche : CUEILLETTE.texte; }, indice: (k) => { const b = reste()[0]; if (b && k > 1) glow(b); return k < 4 || !b ? CUEILLETTE.touche : aide(dire, el, CUEILLETTE.touche, () => cueillir(b)); } };
  const sc = partie("cueillette", el, "comptez avec lui, une pomme pour un nombre ; puis demandez-lui combien il y en a, sans recompter.", fin, () => etape);
  sc.reprendre = () => { if (!fini && !attend() && n < POMMES.length) void dire(CUEILLETTE.touche); };
  return sc;
}

const u = (n: number, min = 0) => (min ? `max(${min}px,calc(var(--u) * ${n}))` : `calc(var(--u) * ${n})`);
export const DEFIS_SCENE_CSS = `
.df-colonne{flex:1 1 0;min-width:0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:${u(16, 8)}}
.df-image{position:absolute;inset:0;pointer-events:none}
.df-image img{display:block;width:100%;height:100%;object-fit:contain}
.df-objet{position:relative;display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;pointer-events:none}
.df-objet img{display:block;width:100%;height:100%;object-fit:contain}
.df-objet.df-vient{visibility:hidden}

.df-nombres{display:flex;justify-content:center;gap:${u(26, 12)}}
.df-nombre{width:${u(176, 96)};height:${u(158, 92)};padding:${u(8, 4)};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${u(8, 4)}}
.df-nombre b{font:700 ${u(80, 42)}/1 "Baloo 2",system-ui,sans-serif;color:#24537F}
.df-points{display:grid;grid-template-columns:repeat(5,auto);justify-content:center;justify-items:center;gap:${u(5, 3)}}
.df-points[data-n="1"],.df-points[data-n="2"],.df-points[data-n="3"],.df-points[data-n="4"]{display:flex}
.df-points i{display:block;width:${u(15, 9)};height:${u(15, 9)};border-radius:50%;background:#2F6FB5}

.df-panier{position:relative;display:block;flex:none;aspect-ratio:460/300;padding:0;border:none;background:none;border-radius:${u(60, 30)};-webkit-tap-highlight-color:transparent}
button.df-panier,button.df-assiette,button.df-rayon,button.df-reserve{cursor:pointer;touch-action:none}
button.df-choix{touch-action:manipulation}
.df-panier>.df-dedans{position:absolute;left:14%;top:20%;width:72%;height:57%;display:grid;grid-template:repeat(2,1fr)/repeat(5,1fr);gap:2%}
.df-deux{display:flex;justify-content:center;align-items:center;gap:${u(44, 12)}}
.df-deux>.df-panier{width:min(46vw,${u(490)})}
.df-compte{position:absolute;right:4%;top:-6%;min-width:${u(74, 40)};height:${u(74, 40)};box-sizing:border-box;padding:0 .2em;border-radius:99px;background:#FFFDF8;border:max(3px,calc(var(--u) * 4)) solid #2F6FB5;font:700 ${u(48, 26)}/${u(64, 33)} "Baloo 2",system-ui,sans-serif;color:#24537F;text-align:center}
.df-panier.ct-dessous,.df-assiette.ct-dessous{box-shadow:0 0 0 max(5px,calc(var(--u) * 7)) rgba(76,143,217,.55)}
.df-panier.glow,.df-panier.right{border-radius:${u(60, 30)}}

.df-autant{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(40, 14)}}
.df-etabli{display:flex;flex-direction:column;gap:${u(22, 12)};width:min(72vw,${u(780)})}
.df-rang{display:grid;grid-template-columns:repeat(var(--c,10),1fr);align-items:center;gap:${u(4, 2)}}
.df-rang>.df-objet{aspect-ratio:1}
.df-modele{padding:${u(26, 12)} ${u(18, 8)};border-radius:${u(30, 18)};background:linear-gradient(180deg,#F3D5AB,#E3B681);box-shadow:inset 0 0 0 max(3px,calc(var(--u) * 4)) #C48F56,var(--ombre-douce)}
.df-rayon{display:block;width:100%;min-height:${u(130, 84)};padding:${u(26, 12)} ${u(18, 8)};border:max(3px,calc(var(--u) * 4)) dashed #7DB3E8;border-radius:${u(30, 18)};background:rgba(255,253,248,.75)}
.df-rayon.ct-dessous{border-style:solid;border-color:#2F6FB5;background:#EDF5FF}
.df-actions{display:flex;flex-direction:column;align-items:center;gap:${u(28, 14)}}
.round.ok.df-coche{width:max(78px,var(--btn));height:max(78px,var(--btn));background:#27804A!important;border-color:#27804A!important}
.df-reserve{position:relative;width:${u(170, 100)};aspect-ratio:1;padding:${u(18, 9)}}
.df-reserve .df-dedans{display:block;width:100%;height:100%}.df-reserve .df-objet{width:100%;height:100%}
.df-reserve::after{content:"+";position:absolute;right:${u(8, 4)};bottom:${u(8, 4)};width:${u(54, 32)};height:${u(54, 32)};border-radius:50%;background:#FFFDF8;box-shadow:inset 0 0 0 3px #4C8FD9;font:700 ${u(46, 27)}/${u(50, 30)} "Baloo 2",system-ui,sans-serif;color:#24537F;text-align:center}

.df-scene-maison{flex:1 1 0;min-height:0;width:100%;box-sizing:border-box;padding-left:${u(84)};display:flex;align-items:center;justify-content:center;gap:${u(44, 14)}}
.df-maison{position:relative;flex:none;height:min(100%,${u(590)});aspect-ratio:480/640}
.df-toit{position:absolute;left:39.6%;top:10.3%;width:20.8%;height:15.6%;display:flex;align-items:center;justify-content:center;font:700 ${u(66, 34)}/1 "Baloo 2",system-ui,sans-serif;color:#24537F}
.df-fenetre{position:absolute;width:31.25%;height:14.4%;display:flex;align-items:center;justify-content:center;gap:${u(10, 5)};border-radius:${u(10, 6)}}
.df-fenetre b{font:700 ${u(54, 28)}/1 "Baloo 2",system-ui,sans-serif;color:#24537F}
.df-fenetre.df-orange b{color:#7A4A10}.df-fenetre.df-orange .df-points i{background:#B96F14}
.df-fenetre .df-points{grid-template-columns:repeat(3,auto)}.df-fenetre .df-points[data-n]:not([data-n="1"]):not([data-n="2"]):not([data-n="3"]){display:grid}
.df-fenetre .df-points i{width:${u(12, 7)};height:${u(12, 7)}}
.df-trou{background:#FFF1C6;box-shadow:0 0 0 max(3px,calc(var(--u) * 4)) #B87300}
.df-vides i{background:transparent!important;box-shadow:inset 0 0 0 max(2px,calc(var(--u) * 2.4)) #7A4A10}
.df-cote{display:flex;flex-direction:column;align-items:center;gap:${u(26, 12)};width:min(58vw,${u(576)})}
.df-petits{gap:${u(20, 8)}}.df-petits>.df-panier{width:min(44vw,${u(278)})}
.df-pile{min-height:${u(118, 84)};padding:${u(18, 9)}}
.df-pile .df-dedans{grid-template-columns:repeat(7,1fr)}
.df-pile.df-vide{border-color:transparent;background:none}
.df-scene-maison>.df-nombres{flex-direction:column}

.df-scene-chapeau{position:relative;display:flex;align-items:center;justify-content:center;width:min(96vw,${u(980)});height:${u(330)}}
.df-ardoise{position:absolute;left:0;top:0;width:${u(170, 92)};aspect-ratio:220/150}
.df-ardoise img{display:block;width:100%;height:100%}
.df-ardoise b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 ${u(66, 36)}/1 "Baloo 2",system-ui,sans-serif;color:#FFFDF8}
.df-table{display:flex;align-items:flex-end;justify-content:center;gap:${u(36, 14)};width:100%;height:100%;padding-left:${u(150, 60)};box-sizing:border-box}
.df-vus,.df-caches{display:grid;grid-template-columns:repeat(var(--k),${u(66, 33)});justify-content:center;gap:${u(5, 3)}}
.df-vus .df-objet,.df-caches .df-objet{width:${u(66, 33)};height:${u(66, 33)}}
.df-dessous{position:relative;width:${u(400, 210)};aspect-ratio:440/280}
.df-caches{position:absolute;left:0;right:0;bottom:4%;opacity:0;transition:opacity .2s}
.df-chapeau{position:absolute;inset:0;transition:transform var(--duree-moyen,.36s) ease-out}
.df-chapeau>img{display:block;width:100%;height:100%;object-fit:contain}
.df-leve .df-chapeau{transform:translate(16%,-60%) rotate(14deg)}.df-leve .df-caches{opacity:1}
.df-ronds{position:absolute;left:50%;top:24%;transform:translateX(-50%);padding:${u(8, 4)} ${u(12, 6)};border-radius:99px;background:rgba(255,253,248,.92)}
.df-ronds i{background:transparent;box-shadow:inset 0 0 0 max(2px,calc(var(--u) * 3)) #24537F;width:${u(24, 13)};height:${u(24, 13)}}

.df-coccinelle{position:relative;flex:none;height:min(58%,${u(370)});aspect-ratio:520/460}
.df-coccinelle>i{position:absolute;border-radius:50%;background:radial-gradient(circle at 36% 30%,#5A6180,#262A3D 62%)}
.df-feuille{position:absolute;left:46.5%;top:15%;width:47%;height:86%;transform-origin:20% 90%;transition:transform var(--duree-moyen,.36s) ease-out,opacity .3s}
.df-feuille img{display:block;width:100%;height:100%;object-fit:fill}
.df-leve .df-feuille{transform:translate(46%,-16%) rotate(38deg);opacity:0}

.df-histoire{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(36, 12)}}
.df-fiches{flex-direction:column}
.df-fiches .df-fiche{width:${u(214, 110)};height:${u(150, 84)};border-color:#A9C8EF;background:linear-gradient(180deg,#FFFFFF,#EDF5FF)}
.df-fiches .df-fiche.saying{border-color:#2F6FB5;box-shadow:0 0 0 max(4px,calc(var(--u) * 6)) rgba(76,143,217,.4)}
.df-fiche .ct-signe{gap:${u(10, 5)}}
.df-fiche b{font:700 ${u(80, 40)}/1 "Baloo 2",system-ui,sans-serif;color:#24537F}
.df-mini{display:block;width:${u(72, 38)};height:${u(72, 38)}}.df-mini img{display:block;width:100%;height:100%;object-fit:contain}
.df-fleche{width:${u(50, 28)};height:${u(50, 28)}}
.df-amis{display:flex;gap:${u(4, 2)}}.df-petit-ami{display:block;width:${u(62, 32)};height:${u(62, 32)}}
.df-tableau{position:relative;flex:none;width:min(94vw,${u(640)});height:${u(330)};display:flex;align-items:center;justify-content:center;gap:${u(26, 10)}}
.df-plateau{position:relative;display:block}
.df-plateau>.df-dedans{position:absolute;display:grid;grid-template:repeat(2,1fr)/repeat(5,1fr);gap:1.5%}
.df-sur-panier-bleu{width:${u(490)};aspect-ratio:460/300}.df-sur-panier-bleu>.df-dedans{left:14%;top:20%;width:72%;height:57%}
.df-sur-assiette{width:${u(540)};aspect-ratio:420/240}.df-sur-assiette>.df-dedans{left:17%;top:19%;width:66%;height:58%}
.df-sur-nenuphars-etang-haut{width:100%;aspect-ratio:760/330}.df-sur-nenuphars-etang-haut>.df-dedans{left:7%;top:8%;width:86%;height:80%}
.df-objet .df-pad{position:absolute;left:4%;bottom:0;width:92%;height:auto}.df-objet .df-pad~img{position:absolute;left:14%;bottom:12%;width:72%;height:auto}
.df-arrive{transition:transform .36s cubic-bezier(.3,.7,.3,1),opacity .2s;transition-delay:calc(var(--i) * .14s)}
.df-tableau:not(.df-apres) .df-arrive{opacity:0;transform:translateY(-110%)}
.df-part{transition:opacity .34s;transition-delay:calc(var(--i) * .14s)}
.df-apres .df-part{opacity:.2}
.df-second{transition:transform .36s ease-out,opacity .2s}
.df-tableau:not(.df-apres) .df-second{opacity:0;transform:translateX(40%)}
.df-convive{display:flex;flex-direction:column;align-items:center;gap:${u(8, 4)}}
.df-ami{display:block;width:${u(76, 42)};height:${u(76, 42)}}
.df-assiette{position:relative;display:block;width:${u(290, 150)};aspect-ratio:420/240;padding:0;border:none;background:none;border-radius:50%;-webkit-tap-highlight-color:transparent}
.df-assiette>.df-dedans{position:absolute;left:18%;top:18%;width:64%;height:60%;display:flex;flex-wrap:wrap;align-content:center;justify-content:center}
.df-assiette .df-objet{width:31%;height:50%}
.df-assiette .df-objet:nth-last-child(n+7),.df-assiette .df-objet:nth-last-child(n+7)~.df-objet{width:19.5%;height:48%}
.df-partage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${u(14, 6)}}
.df-tas{width:min(46vw,${u(272)})}
.df-assiettes{display:flex;gap:${u(12, 4)}}
.df-partage .df-assiette{width:${u(204, 118)}}
.df-colonne>.df-partage>.df-tas{width:min(60vw,${u(350)})}.df-colonne>.df-partage .df-assiette{width:${u(290, 150)}}.df-colonne>.df-partage .df-assiettes{gap:${u(34, 12)}}
.df-partage .df-convive{position:relative}
.df-partage .df-ami{position:absolute;left:-7%;top:-29%;z-index:1;width:${u(62, 36)};height:${u(62, 36)};pointer-events:none}
.df-paquets{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:${u(14, 6)}}
.df-paquet{position:relative;display:block;width:${u(200, 96)};aspect-ratio:1.06}
.df-paquets[data-a="2"] .df-paquet{width:${u(270, 130)}}
.df-paquets[data-a="4"] .df-paquet,.df-paquets[data-a="5"] .df-paquet{width:${u(150, 80)}}
.df-paquets[data-a="4"]{max-width:${u(460)}}
.df-h-nenuphars .df-paquet{aspect-ratio:1.44}
.df-h-nenuphars .df-paquets[data-a="2"] .df-paquet{width:${u(300, 140)}}
.df-h-nenuphars .df-paquets[data-a="4"] .df-paquet,.df-h-nenuphars .df-paquets[data-a="5"] .df-paquet{width:${u(200, 100)}}
.df-groupe{position:absolute;left:12%;right:12%;top:10%;height:62%;display:flex;flex-wrap:wrap;align-content:center;justify-content:center}
.df-groupe .df-objet{width:33%;height:50%}
.df-groupe[data-n="2"] .df-objet{width:47%;height:80%}.df-groupe[data-n="4"] .df-objet{width:42%}
.df-nappe{position:absolute;inset:-3% -2%;z-index:2;pointer-events:none;opacity:0;transform:translateY(-34%) scaleY(.5);transition:transform var(--duree-moyen,.36s) ease-out,opacity .3s}
.df-nappe img{display:block;width:100%;height:100%;object-fit:fill}
.df-nappe b{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:${u(104, 54)};height:${u(104, 54)};box-sizing:border-box;border-radius:50%;background:#FFF8E8;border:max(3px,calc(var(--u) * 4)) solid #A9C8EF;display:flex;align-items:center;justify-content:center;font:700 ${u(74, 38)}/1 "Baloo 2",system-ui,sans-serif;color:#24537F}
.df-couvert .df-nappe{opacity:1;transform:none;pointer-events:auto}

.df-visite{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(60, 20)}}
.df-etage-bouton{position:absolute;left:11%;width:78%;height:20%;border:none;background:none;padding:0;border-radius:${u(20, 12)};cursor:pointer}
.df-volets .df-fenetre{overflow:hidden}
.df-volets .df-fenetre::before,.df-volets .df-fenetre::after{content:"";position:absolute;top:0;bottom:0;width:50%;box-sizing:border-box;background:linear-gradient(90deg,#4C8FD9,#3D7DC6);border:max(2px,calc(var(--u) * 3)) solid #2F6FB5;transition:transform var(--duree-moyen,.36s) ease-out}
.df-volets .df-fenetre.df-orange::before,.df-volets .df-fenetre.df-orange::after{background:linear-gradient(90deg,#F0A23C,#E0912A);border-color:#B96F14}
.df-volets .df-fenetre::before{left:0;transform-origin:0 50%}.df-volets .df-fenetre::after{right:0;transform-origin:100% 50%}
.df-volets .df-ouverte::before,.df-volets .df-ouverte::after{transform:scaleX(0)}

.df-verger{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:${u(30, 10)}}
.df-pommier{position:relative;flex:none;height:min(100%,${u(590)});aspect-ratio:640/600}
.df-pomme{position:absolute;width:10.6%;height:11.3%;padding:0;border:none;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.df-pomme::after{content:"";position:absolute;inset:-20%}
.df-pomme img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
.df-pomme.ct-partie{visibility:hidden}
.df-recolte{width:min(44vw,${u(430)})}

@media (orientation:portrait){
  .df-deux{flex-direction:column}.df-deux>.df-panier{width:min(80vw,${u(560)})}
  .df-petits{flex-direction:row}.df-petits>.df-panier{width:min(46vw,${u(386)})}
  .df-autant,.df-scene-maison,.df-histoire,.df-verger,.df-visite{flex-direction:column;justify-content:space-evenly}
  .df-etabli{width:94vw}.df-actions{flex-direction:row}
  .df-scene-maison{padding:0 0 ${u(50)}}
  .df-maison{height:${u(540)};flex:0 1 auto}.df-cote{width:94vw}
  .df-scene-maison>.df-nombres,.df-fiches{flex-direction:row}
  .df-pommier{height:${u(620)};flex:0 1 auto}
  .df-scene-chapeau{height:${u(400)}}.df-table{padding-left:0}
  .df-tableau{width:94vw;height:${u(450)}}
  .df-sur-panier-bleu{width:${u(640)}}.df-sur-assiette{width:${u(660)}}
  .df-h-apporter .df-assiette{width:${u(352)}}
  .df-partage{gap:${u(34, 14)}}.df-tas{width:${u(360)}}.df-partage .df-assiette{width:${u(238, 118)}}
  .df-colonne>.df-partage>.df-tas{width:${u(480)}}.df-colonne>.df-partage .df-assiette{width:${u(350)}}
  .df-paquet{width:${u(244)}}.df-paquets[data-a="2"] .df-paquet{width:${u(360)}}.df-paquets[data-a="4"] .df-paquet,.df-paquets[data-a="5"] .df-paquet{width:${u(218)}}.df-paquets[data-a="4"]{max-width:${u(640)}}
  .df-h-nenuphars .df-paquets[data-a="2"] .df-paquet{width:${u(370)}}.df-h-nenuphars .df-paquets[data-a="4"] .df-paquet,.df-h-nenuphars .df-paquets[data-a="5"] .df-paquet{width:${u(244)}}
}
`;
