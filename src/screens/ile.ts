// Écran d'une île dessinée (livraison 2) : le décor couvre l'écran, chaque lieu ouvre son activité, l'étiquette du
// lieu (pastille) est posée par-dessus à sa taille réelle, Plume vole près de l'activité qu'elle conseille.
// Utilisé par l'appli (île des Nombres) et par la vitrine. Le modèle des îles est dans src/iles.ts.
import { ACTIVITY_BY_ID } from "../activities/index";
import { boutonRond, bullePlume, pastille, ruban } from "../design/composants";
import type { IleId } from "../design/jetons";
import { CADRE, echelle, versEcran, type Ile, type Point } from "../iles";
import { urlImage } from "../images";
import { PERSONNAGES, type Boite, type ImageCadree } from "../illustrations";
import { angles, ecrite } from "../temps";
import { h, wobble } from "../ui";
import { decorVivant, type DecorVivant } from "./vivant";

export const imgIllustration = (im: ImageCadree, cls = "", alt = "") =>
  h("img", { class: cls, src: urlImage(`illustrations/${im.fichier}`), alt, draggable: "false" }) as HTMLImageElement;
const poser = (el: HTMLElement, [x, y, l, ht]: number[], k = 1) => {
  el.style.cssText += `;position:absolute;left:${x * k}px;top:${y * k}px;width:${l * k}px;height:${ht * k}px`;
  return el;
};

// Plume en pièces : corps et ailes alignés, battement d'ailes lent et souple (le guide est l'élément le plus calme).
// echelle : taille de Plume (0,58 sur une île) ; le cadre rendu fait 360 x 300 à l'échelle 0,9, ancré en (170, 160).
export const PLUME_CADRE = { l: 360, h: 300, ax: 170, ay: 160 } as const;
const PLUME_ECHELLE = 0.58; // taille de Plume sur une île
const F = PLUME_ECHELLE / 0.9; // le cadre de rendu de Plume est à l'échelle 0,9
export function plumeAnime(_echelle?: number): HTMLElement {
  // Pièces placées en pourcentage du cadre de rendu de Plume : la taille vient du conteneur (ou du style posé par
  // l'appelant), à n'importe quelle échelle.
  const cadre = h("div", { class: "plume-vol", "aria-hidden": "true" });
  for (const nom of ["piece-aile-ar", "piece-corps", "piece-aile-av"]) {
    const p = PERSONNAGES[`plume-${nom}`];
    const [x, y, l, ht] = p.boite;
    const el = imgIllustration(p, nom.startsWith("piece-aile") ? "plume-aile" : "plume-corps");
    el.style.cssText = `position:absolute;left:${(x / PLUME_CADRE.l) * 100}%;top:${(y / PLUME_CADRE.h) * 100}%;width:${(l / PLUME_CADRE.l) * 100}%;height:${(ht / PLUME_CADRE.h) * 100}%`;
    if (p.pivot) el.style.transformOrigin = `${p.pivot[0] * 100}% ${p.pivot[1] * 100}%`;
    cadre.appendChild(el);
  }
  return cadre;
}

// Où Plume vole pour conseiller un lieu : à sa gauche, un peu au-dessus, tournée vers lui.
export function pointPlume(boite: Boite | undefined, defaut: [number, number]): Point {
  if (!boite) return { x: defaut[0], y: defaut[1] };
  const [x, y] = boite;
  return { x: Math.min(CADRE.l - 160, Math.max(110, x + 30)), y: Math.min(CADRE.h - 220, Math.max(160, y + 12)) };
}

// La bulle de Plume, à côté d'elle : ses places possibles (l'écart avec Plume). La première où rien ne la couvre est la bonne :
// quand une île se remplit, l'étiquette d'un nouveau lieu peut tomber sur la place habituelle (celle de « J'écris avec Mona »
// cachait toute la bulle des chants ; celle du volcan, le haut de celle du tri).
const PLACES_BULLE: readonly Point[] = [[132, -64], [140, -104], [132, -34], [110, -132], [60, -140], [150, -150], [136, 20]].map(([x, y]) => ({ x, y }));
export const placesBulle = (perchoir?: readonly [number, number, number, number]): readonly Point[] => (perchoir ? [{ x: perchoir[2], y: perchoir[3] }, ...PLACES_BULLE] : PLACES_BULLE);
/** Un rectangle à l'écran : son milieu et sa taille. */
export interface Bloc extends Point { l: number; h: number }
/** Un coin couvert ne gêne pas le doigt : jusqu'à cette part de la bulle, on garde la place d'avant, plus près de Plume. */
const COIN_COUVERT = 0.12;
/** Parmi ces places (des milieux, à l'écran), la première que rien ne couvre (ou presque) ; à défaut, la moins couverte. `haut` :
 *  le bas du bandeau de l'île. */
export function placeBulle(places: readonly Point[], bulle: { l: number; h: number }, genes: readonly Bloc[], haut = 0): Point & { couvert: number } {
  let mieux: (Point & { couvert: number }) | null = null;
  for (const p of places) {
    let couvert = Math.max(0, haut - (p.y - bulle.h / 2)) * bulle.l;
    for (const g of genes) {
      const x = Math.min(p.x + bulle.l / 2, g.x + g.l / 2) - Math.max(p.x - bulle.l / 2, g.x - g.l / 2), y = Math.min(p.y + bulle.h / 2, g.y + g.h / 2) - Math.max(p.y - bulle.h / 2, g.y - g.h / 2);
      if (x > 0 && y > 0) couvert += x * y;
    }
    if (!mieux || couvert < mieux.couvert) mieux = { ...p, couvert };
    if (couvert <= COIN_COUVERT * bulle.l * bulle.h) return { ...p, couvert };
  }
  return mieux!;
}

// Ce que dit Plume en arrivant sur une île dessinée (avant de présenter les lieux et de donner son conseil).
const BIENVENUE: Record<IleId, string> = {
  nombres: "Bienvenue sur l'île des Nombres !", mots: "Bienvenue sur l'île des Mots !", port: "Bienvenue au Port des Voyages !",
  enigmes: "Bienvenue sur l'île des Énigmes !", decouvertes: "Bienvenue sur l'île des Découvertes !", atelier: "Bienvenue sur l'île de l'Atelier !",
  coeur: "Bienvenue sur l'île du Cœur !", ciel: "Bienvenue sur l'île du Ciel !",
};
const HOTE_PARLE: Partial<Record<IleId, string>> = { nombres: "Basile", mots: "Mona", enigmes: "Rico", decouvertes: "Octave", atelier: "Kiki", coeur: "Pico", ciel: "Nova" };
export const bienvenueIle = (id: IleId): string[] => [BIENVENUE[id], ...(HOTE_PARLE[id] ? [`${HOTE_PARLE[id]} te fait coucou !`] : [])];

export interface OptionsIle {
  conseil?: string; // lieu conseillé par Plume
  titre?: (id: string) => string | undefined; // nom d'un lieu (les écrans à part n'ont pas de module d'activité)
  disponible?: (id: string) => boolean; // un lieu fermé garde son étiquette, avec un cadenas
  cache?: (id: string) => boolean; // un lieu hors du parcours de l'enfant : son dessin reste, sans étiquette, et ne s'ouvre pas
  onLieu?: (id: string, el: HTMLElement) => void;
  onRetour?: () => void;
  onEcoute?: () => void;
  onPlume?: () => void;
}

/** Les aiguilles de la grande horloge de l'île du Ciel (livraison 6, lot 4) : elles donnent l'heure qu'il est vraiment, celle
 *  de l'iPad. Les mêmes couleurs que dans « L'horloge de Nova » : la petite orange, la grande bleue. */
export function aiguillesDeLile([cx, cy, r]: readonly [number, number, number], toutes = 10000): SVGSVGElement {
  const main = h("div", { html: `<svg class="ile-heure" viewBox="${-r} ${-r} ${2 * r} ${2 * r}" aria-hidden="true" style="left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px">`
    + `<path class="petite" d="M0 ${r * 0.12}V${-r * 0.48}" stroke="#D9661F" stroke-width="${r * 0.2}"/><path class="grande" d="M0 ${r * 0.14}V${-r * 0.74}" stroke="#2F6FB8" stroke-width="${r * 0.12}"/><circle r="${r * 0.12}" fill="#FFC145" stroke="#7A5A2A" stroke-width="1"/></svg>` });
  const svg = main.firstElementChild as SVGSVGElement;
  let minuteur: ReturnType<typeof setInterval> | undefined, pose = false, essais = 0;
  const mettre = () => {
    // l'écran est parti (ou il n'est jamais venu) : l'horloge s'arrête
    if (!svg.isConnected && (pose || essais++ > 2)) { clearInterval(minuteur); return; }
    pose ||= svg.isConnected;
    const t = new Date(), a = angles(ecrite(t.getHours(), t.getMinutes()));
    svg.querySelector(".petite")!.setAttribute("transform", `rotate(${a.petite})`);
    svg.querySelector(".grande")!.setAttribute("transform", `rotate(${a.grande})`);
  };
  mettre();
  minuteur = setInterval(mettre, toutes);
  return svg;
}

export function ecranIle(ile: Ile, o: OptionsIle = {}): { el: HTMLElement; ajuster: () => void; vivant: DecorVivant | null } {
  const q = ile.quartiers[0];
  const d = q.decor;
  const cadre = h("div", { class: "ile-cadre", style: `width:${CADRE.l}px;height:${CADRE.h}px` });
  const dessus = h("div", { class: "ile-dessus" });
  const ancres: { el: HTMLElement; p: Point }[] = [];
  const ancrer = (el: HTMLElement, p: Point) => { const a = h("div", { class: "ile-ancre" }, el); dessus.appendChild(a); ancres.push({ el: a, p }); };
  let pp: Point | null = null, places = placesBulle(), plume: HTMLElement | null = null, bulleAncre: HTMLElement | null = null;
  let vivant: DecorVivant | null = null;
  const toucher = (id: string, el: HTMLElement) => { if (o.onLieu) o.onLieu(id, el); else wobble(el); };
  if (d) {
    cadre.appendChild(poser(imgIllustration(d.base, "ile-base", ""), d.base.boite));
    // le décor vivant (livraison 4) : la mer et le ciel juste au-dessus du dessin de base, le reste au-dessus des lieux ;
    // ce qui est posé sur un lieu (la grenouille sur l'étang, la fumée du petit volcan) ouvre ce lieu
    vivant = decorVivant(d, cadre, {}, {
      ouvrir: (id) => { const lieu = cadre.querySelector<HTMLElement>(`img.ile-lieu[data-lieu="${id}"]`); if (lieu) toucher(id, lieu); },
    });
    cadre.append(...vivant.fond);
    for (const [e, r] of Object.entries(d.remplissages)) if (!q.lieux.some((l) => l.emplacement === e)) cadre.appendChild(poser(imgIllustration(r), r.boite));
    // Les lieux sont posés du plus haut au plus bas de l'île (ce qui est devant est plus bas) : là où la boîte d'un lieu
    // passe sur le dessin d'un autre, c'est le dessin qui répond au doigt (le marché et le goûter des Nombres).
    const bas = (id: string) => { const b = d.lieux[id]?.boite; return b ? b[1] + b[3] : 0; };
    for (const l of [...q.lieux].sort((a, b) => bas(a.ids[0]) - bas(b.ids[0]))) {
      const id = l.ids[0];
      const im = d.lieux[id];
      if (!im) continue;
      // le lieu dessiné se touche aussi : c'est la plus grande cible de l'écran
      const lieu = poser(imgIllustration(im, "ile-lieu", ""), im.boite);
      if (o.cache?.(id)) { lieu.style.pointerEvents = "none"; cadre.appendChild(lieu); continue; }
      lieu.dataset.lieu = id;
      lieu.addEventListener("click", () => toucher(id, lieu));
      cadre.appendChild(lieu);
    }
    if (d.horloge && d.lieux.horloge) cadre.appendChild(aiguillesDeLile(d.horloge));
    cadre.append(...vivant.haut);
    const conseil = o.conseil ? d.lieux[o.conseil]?.boite : undefined;
    const perchoir = o.conseil ? d.perchoirs?.[o.conseil] : undefined; // un petit lieu : elle vole à côté, sans le cacher
    pp = perchoir ? { x: perchoir[0], y: perchoir[1] } : pointPlume(conseil, d.plume);
    places = placesBulle(perchoir);
    plume = plumeAnime(PLUME_ECHELLE);
    plume.style.cssText = `position:absolute;left:${pp.x - PLUME_CADRE.ax * F}px;top:${pp.y - PLUME_CADRE.ay * F}px;width:${PLUME_CADRE.l * F}px;height:${PLUME_CADRE.h * F}px`;
    cadre.appendChild(plume);
    const bulle = bullePlume({ queue: "gauche", onclick: () => (o.onPlume ? o.onPlume() : wobble(bulle)) });
    bulleAncre = h("div", { class: "ile-ancre" }, bulle);
    dessus.appendChild(bulleAncre);
  }
  for (const l of q.lieux) {
    const id = l.ids[0];
    if (o.cache?.(id)) continue;
    const titre = o.titre?.(id) ?? ACTIVITY_BY_ID[id]?.title ?? id;
    const ouvert = o.disponible ? o.disponible(id) : true;
    const court = ACTIVITY_BY_ID[id]?.court;
    const p = pastille({ titre: court ?? titre, ile: ile.id, conseillee: id === o.conseil && ouvert, onclick: () => toucher(id, p) });
    p.dataset.act = id;
    if (court) p.setAttribute("aria-label", titre);
    if (!ouvert) { p.classList.add("fermee"); p.setAttribute("aria-label", `${titre}, pas encore ouverte`); }
    ancrer(p, l.pastille);
  }
  const ecran = h("section", { class: `ile-ecran${d?.vivant?.nuit ? " nuit" : ""}`, "aria-label": ile.nom }, cadre, dessus,
    h("div", { class: "ile-haut" },
      boutonRond({ icone: "map", etiquette: "Retour à la carte", onclick: o.onRetour }),
      ruban({ texte: ile.nom, ile: ile.id }),
      boutonRond({ icone: "ear", etiquette: "Écouter la consigne", onclick: o.onEcoute })));
  const ajuster = () => {
    const taille = { l: ecran.clientWidth, h: ecran.clientHeight };
    if (!taille.l || !taille.h) return;
    const k = echelle(taille);
    cadre.style.transform = `translate(-50%, -50%) scale(${k})`;
    // chaque étiquette reste entière à l'écran (portrait : le dessin est rogné sur les côtés)
    for (const { el, p } of ancres) {
      const e = versEcran(p, taille);
      const demi = (el.offsetWidth || 0) / 2 + 8;
      el.style.left = `${demi ? Math.min(Math.max(e.x, demi), taille.l - demi) : e.x}px`;
      el.style.top = `${e.y}px`;
    }
    // Plume et sa bulle restent dans la partie visible du dessin (portrait : le dessin est rogné sur les côtés)
    if (pp && plume && bulleAncre) {
      const gauche = (taille.l - CADRE.l * k) / 2;
      const x0 = Math.max(0, -gauche / k) + 6, x1 = Math.min(CADRE.l, (taille.l - gauche) / k) - 6;
      const ax = PLUME_CADRE.ax * F, w = PLUME_CADRE.l * F;
      const px = Math.min(Math.max(pp.x, x0 + ax), x1 - (w - ax));
      plume.style.left = `${px - ax}px`;
      const bulle = { l: bulleAncre.offsetWidth || 90, h: bulleAncre.offsetHeight || 84 }, demi = bulle.l / 2 + 8, y0 = pp.y;
      const libres = places.map((q) => { const e = versEcran({ x: px + q.x, y: y0 + q.y }, taille); return { x: Math.min(Math.max(e.x, demi), taille.l - demi), y: e.y }; });
      // (une étiquette prend le doigt un peu au-delà de son bord : sa zone de toucher fait 82 points de haut)
      const genes = ancres.map(({ el }) => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top), l: el.offsetWidth, h: Math.max(82, el.offsetHeight) }));
      const e = placeBulle(libres, bulle, genes, ecran.querySelector<HTMLElement>(".ile-haut")?.offsetHeight ?? 0);
      bulleAncre.style.left = `${e.x}px`;
      bulleAncre.style.top = `${e.y}px`;
    }
    // hors du dessin, le ciel et la mer continuent avec les couleurs de ses bords : aucun raccord visible
    const haut = (taille.h - CADRE.h * k) / 2;
    ecran.style.setProperty("--haut", `${haut}px`);
    ecran.style.setProperty("--bas", `${haut + CADRE.h * k}px`);
  };
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(ajuster).observe(ecran);
  requestAnimationFrame(ajuster);
  vivant?.demarrer();
  (ecran as HTMLElement & { _vivant?: DecorVivant | null })._vivant = vivant; // pour les tests de bout en bout
  return { el: ecran, ajuster, vivant };
}

export const ILE_CSS = `
.ile-heure{position:absolute;overflow:visible;pointer-events:none}
.ile-heure path{fill:none;stroke-linecap:round}
.ile-ecran{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(to bottom,#A9DFEC 0,#BBE9EF var(--haut,0px),#31A6B5 var(--bas,100%),#2A9AAD 100%)}
.ile-ecran.nuit{background:linear-gradient(to bottom,#2F3C7C 0,#3A488E var(--haut,0px),#3F61A4 var(--bas,100%),#355394 100%)}
.ile-cadre img.ile-base{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%)}
.ile-cadre{position:absolute;left:50%;top:50%;transform-origin:center}
.ile-cadre img{display:block;user-select:none;-webkit-user-select:none;pointer-events:none}
.ile-cadre img.ile-lieu{pointer-events:auto;cursor:pointer}
.ile-dessus{position:absolute;inset:0;pointer-events:none}
.ile-ancre{position:absolute;transform:translate(-50%,-50%)}
.ile-ancre>*{pointer-events:auto}
.ile-haut{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:space-between;padding:var(--esp-5) var(--esp-5) 0}
.a-pastille.fermee{opacity:.72}
.ile-ecran .a-pastille.saying{box-shadow:0 0 0 var(--esp-2) rgba(255,193,69,.75),var(--ombre-posee);transform:scale(1.06)}
.ile-cadre img.ile-lieu{transition:transform var(--duree-moyen) var(--courbe-rebond),filter var(--duree-appui);transform-origin:50% 90%}
.ile-cadre img.ile-lieu:active{transform:scale(.98);filter:brightness(1.06);transition-duration:var(--duree-appui)}
.plume-vol{position:absolute;inset:0;pointer-events:none}
.plume-vol img{position:absolute}
.plume-aile{animation:plume-battement var(--duree-battement-plume) var(--courbe-calme) infinite alternate}
.plume-vol{animation:plume-flotte calc(var(--duree-battement-plume) * 2) var(--courbe-calme) infinite alternate}
@keyframes plume-battement{from{transform:rotate(3deg)}to{transform:rotate(-16deg)}}
@keyframes plume-flotte{from{translate:0 -2px}to{translate:0 2px}}
`;
