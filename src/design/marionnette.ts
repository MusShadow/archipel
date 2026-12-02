// Marionnettes peintes (retours de l'essai, lot D) : de petites scènes animées, légères et hors ligne, plutôt que des
// vidéos. Une scène est un SVG du cadre de rendu de ses pièces (des images de l'atelier d'illustration, posées à leur
// place dans le cadre : scripts/illustration/marionnettes.py) ; chaque pièce est un groupe que l'on déplace, tourne,
// agrandit ou fait apparaître, autour de son pivot. Les mouvements sont calculés image par image
// (requestAnimationFrame) et posés en attribut « transform » du SVG : les mêmes sur l'iPad et dans Chrome.
// « Réduire les animations » : la scène montre tout de suite sa dernière image, rien ne bouge.
import { image, srcDe } from "./dessins";

/** L'état d'une pièce : décalage (unités du cadre), rotation (degrés), échelle, opacité. */
export interface Etat { x: number; y: number; r: number; s: number; o: number }
type Prop = keyof Etat;
const PROPS: Prop[] = ["x", "y", "r", "s", "o"];
const NEUTRE: Etat = { x: 0, y: 0, r: 0, s: 1, o: 1 };

export type Courbe = "lin" | "doux" | "sortie" | "entree" | "rebond" | "chute";
const COURBES: Record<Courbe, (t: number) => number> = {
  lin: (t) => t,
  doux: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  sortie: (t) => 1 - (1 - t) ** 3,
  entree: (t) => t * t * t,
  rebond: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; },
  chute: (t) => { // tombe et rebondit un peu (le casque qui se pose)
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

export interface Piece {
  nom: string;
  /** Une image de l'atelier, posée à sa place dans le cadre ; ou du SVG tracé dans le repère du cadre. */
  image?: string; svg?: string;
  /** Le point autour duquel la pièce tourne et grandit (unités du cadre). Par défaut : le milieu de son image. */
  pivot?: [number, number];
  etat?: Partial<Etat>;
  cls?: string;
}
/** Un geste : de « de » à « a » (ms), la pièce va vers l'état donné ; « vague » ajoute un balancement (la marche). */
export interface Geste {
  p: string; de: number; a: number; vers?: Partial<Etat>; courbe?: Courbe;
  vague?: { r?: number; y?: number; periode: number };
}

const reduit = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** « Réduire les animations » est demandé (pour les mouvements que l'appli calcule elle-même). */
export const mouvementReduit = reduit;
const NS = "http://www.w3.org/2000/svg";
const r2 = (n: number) => Math.round(n * 100) / 100;

interface Suivi { g: SVGGElement; pivot: [number, number]; etat: Etat }

export interface Scene {
  el: SVGSVGElement;
  /** Pose une pièce dans un état, tout de suite. */
  poser: (nom: string, etat: Partial<Etat>) => void;
  etat: (nom: string) => Etat;
  /** Joue des gestes ; la promesse se résout à la fin (tout de suite avec « Réduire les animations », et aussi quand la
   *  scène a quitté l'écran : ce qui suit doit alors vérifier qu'elle y est encore). */
  jouer: (gestes: Geste[]) => Promise<void>;
  /** Ajoute une pièce en cours de route (une étincelle, une bouffée). */
  ajouter: (p: Piece, avant?: string) => void;
  retirer: (nom: string) => void;
  /** Arrête ce qui se joue (la scène quitte l'écran). */
  stop: () => void;
}

/** Une scène : le cadre [l, h] de ses pièces et ses pièces, du fond vers le devant. echelle : combien d'unités du cadre
 *  de l'atelier font une unité de la scène (le volcan est rendu trois fois plus grand que son repère) ; vue : la partie
 *  du cadre que l'on montre (x, y, l, h), tout le cadre par défaut. */
export function scene(cadre: [number, number], pieces: Piece[], o: { cls?: string; label?: string; interactif?: boolean; echelle?: number; vue?: [number, number, number, number]; deborde?: boolean } = {}): Scene {
  const [W, H] = cadre;
  const ech = o.echelle ?? 1;
  const el = document.createElementNS(NS, "svg");
  el.setAttribute("viewBox", (o.vue ?? [0, 0, W, H]).join(" "));
  el.setAttribute("class", `marionnette${o.cls ? ` ${o.cls}` : ""}`);
  // une image pour les lecteurs d'écran ; ou, si l'on y touche des choses (les parties du volcan), un groupe nommé
  if (o.interactif) { el.setAttribute("role", "group"); if (o.label) el.setAttribute("aria-label", o.label); }
  else if (o.label) { el.setAttribute("role", "img"); el.setAttribute("aria-label", o.label); } else el.setAttribute("aria-hidden", "true");
  // ce qui sort du cadre ne se voit pas (Basile qui arrive de loin), sauf si la scène le demande
  el.style.cssText = `display:block;width:100%;height:100%;overflow:${o.deborde ? "visible" : "hidden"}`;
  const suivis = new Map<string, Suivi>();
  // Qui fait bouger chaque propriété (« pièce.propriété ») : un geste prend la main quand son premier segment commence
  // (pas avant : jusque-là, la propriété continue sa route), un « poser » tout de suite ; un geste plus ancien encore
  // en cours ne l'écrit plus (deux poses demandées coup sur coup ne se battent pas).
  const proprio = new Map<string, number>();
  let jeux = 0;
  const prendre = (nom: string, etat: Partial<Etat>, id: number) => { for (const k of PROPS) if (etat[k] !== undefined) proprio.set(`${nom}.${k}`, id); };
  let vivant = true;
  const appliquer = (s: Suivi) => {
    const { x, y, r, s: k, o: op } = s.etat;
    const [px, py] = s.pivot;
    s.g.setAttribute("transform", `translate(${r2(x + px)} ${r2(y + py)}) rotate(${r2(r)}) scale(${r2(k)}) translate(${r2(-px)} ${r2(-py)})`);
    s.g.setAttribute("opacity", String(r2(Math.max(0, Math.min(1, op)))));
    s.g.style.display = op <= 0.001 ? "none" : "";
  };
  const ajouter = (p: Piece, avant?: string) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("data-p", p.nom);
    if (p.cls) g.setAttribute("class", p.cls);
    let pivot: [number, number] = p.pivot ?? [W / 2, H / 2];
    if (p.image) {
      const im = image(p.image);
      if (im) {
        const [bx, by, bl, bh] = im.boite.map((v) => v / ech);
        const img = document.createElementNS(NS, "image");
        img.setAttribute("href", srcDe(im));
        img.setAttribute("x", String(bx)); img.setAttribute("y", String(by));
        img.setAttribute("width", String(bl)); img.setAttribute("height", String(bh));
        img.setAttribute("preserveAspectRatio", "none");
        g.appendChild(img);
        if (!p.pivot) pivot = [bx + bl / 2, by + bh / 2];
      }
    }
    if (p.svg) g.insertAdjacentHTML("beforeend", p.svg);
    const ref = avant ? suivis.get(avant)?.g : null;
    if (ref) el.insertBefore(g, ref); else el.appendChild(g);
    const s: Suivi = { g, pivot, etat: { ...NEUTRE, ...p.etat } };
    suivis.set(p.nom, s);
    appliquer(s);
  };
  for (const p of pieces) ajouter(p);
  let rafId = 0;
  const sc: Scene = {
    el,
    poser: (nom, etat) => { const s = suivis.get(nom); if (s) { prendre(nom, etat, ++jeux); Object.assign(s.etat, etat); appliquer(s); } },
    etat: (nom) => ({ ...(suivis.get(nom)?.etat ?? NEUTRE) }),
    ajouter,
    retirer: (nom) => { suivis.get(nom)?.g.remove(); suivis.delete(nom); },
    stop: () => { vivant = false; cancelAnimationFrame(rafId); },
    jouer: (gestes) => new Promise<void>((fini) => {
      // Les pistes : pour chaque pièce et chaque propriété, des segments (de, a, départ, arrivée), dans l'ordre.
      // Le départ d'un segment est la valeur de la propriété quand il commence : les gestes s'enchaînent.
      const tri = [...gestes].sort((a, b) => a.de - b.de);
      const fin = Math.max(0, ...tri.map((g) => g.a));
      if (reduit() || !vivant || typeof requestAnimationFrame !== "function") {
        for (const g of tri) if (g.vers) sc.poser(g.p, g.vers);
        fini(); return;
      }
      const id = ++jeux;
      const pris = new Set<string>(); // les propriétés dont ce geste a pris la main
      interface Seg { de: number; a: number; v: number; depart?: number; courbe: (t: number) => number }
      const pistes = new Map<string, Map<Prop, Seg[]>>();
      for (const g of tri) {
        if (!g.vers) continue;
        const parP = pistes.get(g.p) ?? new Map<Prop, Seg[]>();
        pistes.set(g.p, parP);
        for (const k of PROPS) {
          const v = g.vers[k];
          if (v === undefined) continue;
          const l = parP.get(k) ?? [];
          l.push({ de: g.de, a: Math.max(g.a, g.de + 1), v, courbe: COURBES[g.courbe ?? "doux"] });
          parP.set(k, l);
        }
      }
      const vagues = tri.filter((g) => g.vague);
      const balancees = new Set(vagues.map((g) => g.p));
      const t0 = performance.now();
      const pas = (now: number) => {
        if (!vivant || !el.isConnected && now - t0 > 400) { fini(); return; } // la scène a quitté l'écran
        const t = Math.min(fin, now - t0);
        for (const [nom, parP] of pistes) {
          const s = suivis.get(nom);
          if (!s) continue;
          for (const [k, segs] of parP) {
            const cle = `${nom}.${k}`;
            if (!pris.has(cle)) {
              if (t < segs[0].de) continue; // pas encore commencé
              pris.add(cle); proprio.set(cle, id);
            }
            if (proprio.get(cle) !== id) continue; // un geste plus récent la fait bouger
            // le départ d'un segment : la valeur de la propriété quand il commence (laissée par ce geste ou un autre)
            let val = s.etat[k];
            for (const sg of segs) {
              if (t < sg.de) break;
              if (sg.depart === undefined) sg.depart = val;
              const u = Math.min(1, (t - sg.de) / (sg.a - sg.de));
              val = sg.depart + (sg.v - sg.depart) * sg.courbe(u);
            }
            s.etat[k] = val;
          }
        }
        // les balancements s'ajoutent à l'état (sans le changer pour la suite) ; la dernière image n'en a plus
        const decal = new Map<string, Partial<Etat>>();
        for (const g of vagues) {
          if (t >= fin || t < g.de || t > g.a) continue;
          const ph = ((t - g.de) / g.vague!.periode) * 2 * Math.PI;
          const d = decal.get(g.p) ?? {};
          if (g.vague!.r) d.r = (d.r ?? 0) + g.vague!.r * Math.sin(ph);
          if (g.vague!.y) d.y = (d.y ?? 0) - g.vague!.y * Math.abs(Math.sin(ph));
          decal.set(g.p, d);
        }
        for (const [nom, s] of suivis) {
          const d = decal.get(nom);
          if (!d) { if (pistes.has(nom) || balancees.has(nom)) appliquer(s); continue; }
          const garde = { ...s.etat };
          s.etat.r += d.r ?? 0; s.etat.y += d.y ?? 0;
          appliquer(s);
          s.etat = garde;
        }
        if (t >= fin) { fini(); return; }
        rafId = requestAnimationFrame(pas);
      };
      rafId = requestAnimationFrame(pas);
    }),
  };
  return sc;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
/** Une image de l'atelier posée à sa place dans une scène dont le cadre de rendu est k fois plus grand que le repère
 *  (les coupes du lot D et du lot E : k = 3). extra : des attributs en plus (un masque…). */
export function calque(nom: string, k: number, extra = ""): string {
  const im = image(nom);
  if (!im) return "";
  const [x, y, l, ht] = im.boite.map((v) => v / k);
  return `<image href="${srcDe(im)}" x="${r1(x)}" y="${r1(y)}" width="${r1(l)}" height="${r1(ht)}" preserveAspectRatio="none"${extra}/>`;
}
/** Un petit sujet de l'atelier (bombe, fumée, vapeur, soleil, Ploc…) centré en (x, y), de la taille donnée (unités). */
export function sujet(nom: string, x: number, y: number, taille: number, cls = ""): string {
  const im = image(nom);
  if (!im) return "";
  const [, , bl, bh] = im.boite;
  const k = taille / Math.max(bl, bh);
  return `<image${cls ? ` class="${cls}"` : ""} href="${srcDe(im)}" x="${r1(x - (bl * k) / 2)}" y="${r1(y - (bh * k) / 2)}" width="${r1(bl * k)}" height="${r1(bh * k)}" preserveAspectRatio="none"/>`;
}
/** Un bouton dessiné dans le SVG (une zone, le soleil, le nuage) : il prend le focus, et Entrée ou Espace le déclenchent
 *  comme un toucher (un « click », que VoiceOver envoie aussi). */
export function activable(g: Element): void {
  g.setAttribute("tabindex", "0");
  g.addEventListener("keydown", (e) => {
    const k = (e as KeyboardEvent).key;
    if (k !== "Enter" && k !== " ") return;
    e.preventDefault();
    g.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

/** Lance les gestes d'une scène qui vient d'être créée, une fois posée sur l'écran (ms plus tard) ; avec « Réduire les
 *  animations », tout de suite : la scène montre sa dernière image dès le départ, sans montrer la première. */
export function lancer(sc: Scene, gestes: Geste[], ms = 120): void {
  if (reduit()) void sc.jouer(gestes);
  else setTimeout(() => void sc.jouer(gestes), ms);
}

/** Une petite gerbe d'étincelles (l'étincelle du décor vivant) autour d'un point, de « de » à « de » + 700 ms. */
export function etincelles(sc: Scene, x: number, y: number, de: number, taille = 26, n = 4): Geste[] {
  const gestes: Geste[] = [];
  const im = image("vivant/etincelle");
  if (!im) return gestes;
  const [, , bl, bh] = im.boite;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI + 0.4, d = taille * 1.6;
    const nom = `etincelle-${Math.round(x)}-${Math.round(y)}-${de}-${i}`;
    const k = taille / Math.max(bl, bh);
    sc.ajouter({ nom, svg: `<image href="${srcDe(im)}" x="${r2(x - (bl * k) / 2)}" y="${r2(y - (bh * k) / 2)}" width="${r2(bl * k)}" height="${r2(bh * k)}"/>`,
      pivot: [x, y], etat: { o: 0, s: 0.3 } });
    gestes.push({ p: nom, de: de + i * 60, a: de + i * 60 + 260, vers: { o: 1, s: 1, x: Math.cos(a) * d * 0.5, y: Math.sin(a) * d * 0.5 }, courbe: "sortie" });
    gestes.push({ p: nom, de: de + i * 60 + 300, a: de + i * 60 + 620, vers: { o: 0, s: 0.6, x: Math.cos(a) * d, y: Math.sin(a) * d }, courbe: "entree" });
  }
  return gestes;
}

export const MARIONNETTE_CSS = `
.marionnette image{pointer-events:none}
`;
