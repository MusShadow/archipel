// Planche de tracé (livraison 6, lot 1) : une lettre ou un chiffre en grand, à suivre au doigt. Le modèle est peint
// comme une lettre de pochoir (un corps clair et large), le trait à faire porte des petits points, un point vert là où
// il commence et une flèche dans son sens ; l'encre de l'enfant se pose par-dessus. Chaque trait levé est corrigé
// (src/traces.ts) : un trait du modèle couvert devient plein, morceau par morceau (le doigt levé au coin du N, le point vert
// attend à ce coin) ; un trait trop loin s'efface doucement, sans gronder.
// La planche ne parle pas : l'activité qui l'emploie dit ce qu'il faut (onTrait).
import { primD } from "../drawings";
import { Doigt, type InfoDoigt, type Pt, type TraitDoigt } from "../doigt";
import { depart, distanceAuModele, echantillon, noter, precisionTrait, reperes, type Glyphe, type NoteTrace } from "../traces";
import { h } from "../ui";

export type Guide = "fort" | "leger" | "aucun";
export interface EvenementTrait {
  trait: TraitDoigt;
  /** le trait était trop loin du modèle : il s'efface */
  loin: boolean;
  note: NoteTrace | null;
  /** traits du modèle faits par ce trait */
  nouveaux: number[];
  /** un morceau de plus est fait, même si le trait entier ne l'est pas encore (le doigt levé au coin du N) */
  avance: boolean;
  /** tous les traits du modèle sont faits */
  fini: boolean;
}
// Le repère du dessin (0 à 100) et une marge tout autour, pour les accents et le point vert d'un trait au bord. Un mot
// en cursive a son propre cadre, plus large (Glyphe.cadre) : la planche prend alors sa forme.
export interface Cadre { x: number; y: number; l: number; h: number }
export const CADRE_PLANCHE: Cadre = { x: -8, y: -8, l: 116, h: 116 };
const NS = "http://www.w3.org/2000/svg";
const reduit = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const SEUIL_LOIN = 0.35;
/** Un contact au moins aussi large (en px) et 1,6 fois plus large que l'autre est une paume. */
export const PAUME = { LARGEUR: 30, RAPPORT: 1.6 } as const;
/** Un contact resté à moins de 3 unités de là où il s'est posé ne trace pas (une paume qui frémit). */
const IMMOBILE = 3;

export class PlancheTrace {
  el: HTMLElement;
  private svg: SVGSVGElement;
  /** au-dessus de l'encre : les flèches, le point vert et le crayon de la démonstration restent visibles */
  private dessus: SVGSVGElement;
  private cv: HTMLCanvasElement;
  private couches: Record<"corps" | "faits" | "points" | "aide" | "demo", SVGGElement>;
  private doigt: Doigt;
  private ro: ResizeObserver | null = null;
  private px = 0;
  private enCours: TraitDoigt | null = null;
  /** le cadre du caractère montré (un mot en cursive est plus large que haut) */
  cadre: Cadre = CADRE_PLANCHE;
  glyphe: Glyphe | null = null;
  guide: Guide = "fort";
  /** l'encre gardée (les traits trop loin sont retirés) */
  encre: TraitDoigt[] = [];
  /** écriture libre (un nombre écrit sans modèle) : l'encre reste telle quelle, rien n'est noté ni effacé */
  libre = false;
  /** dans une activité, l'enfant peut tracer pendant la démonstration (« Suis le crayon de Kiki avec ton doigt ») ;
   *  sur la page d'essai, la planche attend la fin de la démonstration */
  tracerPendantDemo = false;
  /** tolérance minimale, en pixels de l'écran (0 : aucune). Dans les activités, la précision demandée suit la taille du
   *  doigt, pas celle de la lettre : une petite lettre (le f) ou un mot sur une planche étroite (en portrait) gardent au
   *  moins cette marge. La page d'essai n'en a pas : elle mesure à la tolérance choisie. */
  tolMinPx = 0;
  /** tous les traits posés, même ceux qui se sont effacés ou ont été annulés (pour l'essai) */
  tous: { trait: TraitDoigt; loin: boolean; annule?: boolean }[] = [];
  faits: boolean[] = [];
  /** les morceaux déjà faits de chaque trait (entre deux coins : la barre penchée du N, puis sa montée) */
  morceaux: boolean[][] = [];
  /** l'ordre dans lequel les traits du modèle ont été faits */
  ordre: number[] = [];
  note: NoteTrace | null = null;
  tol = 9;
  need = 0.75;
  /** La tolérance appliquée : `tol`, ou plus si la planche est petite à l'écran (`tolMinPx`). */
  get tolEff(): number {
    const l = this.el?.clientWidth ?? 0;
    if (!this.tolMinPx || !l) return this.tol;
    return Math.max(this.tol, Math.round(((this.tolMinPx * this.cadre.l) / l) * 10) / 10);
  }
  actif = false;
  couleurFait = "#B86E00";
  /** l'épaisseur de l'encre, en unités du dessin (sinon, à la mesure de la lettre) */
  trait?: number;
  private jeton = 0;
  private actifAvantDemo: boolean | null = null;
  onTrait?: (ev: EvenementTrait) => void;
  onDebut?: () => void;
  /** ce qui compte d'un trait, en morceaux (le miroir ne juge pas l'encre posée le long de son trait) ; sinon, tout. Aucun
   *  morceau : l'encre reste, sans être jugée ; null : elle s'efface (posée sur la moitié déjà peinte) */
  utile?: (pts: Pt[]) => Pt[][] | null;
  /** le doigt avance (les repères du miroir s'allument à son passage) */
  onPoint?: (p: Pt) => void;

  constructor(opts: { label?: string } = {}) {
    this.svg = document.createElementNS(NS, "svg") as SVGSVGElement;
    this.svg.setAttribute("viewBox", `${CADRE_PLANCHE.x} ${CADRE_PLANCHE.y} ${CADRE_PLANCHE.l} ${CADRE_PLANCHE.h}`);
    this.svg.setAttribute("aria-hidden", "true");
    this.svg.setAttribute("class", "pl-svg");
    this.dessus = this.svg.cloneNode(false) as SVGSVGElement;
    this.dessus.setAttribute("class", "pl-svg pl-dessus");
    const couche = (nom: string, dans: SVGSVGElement) => { const g = document.createElementNS(NS, "g") as SVGGElement; g.setAttribute("class", `pl-${nom}`); dans.appendChild(g); return g; };
    this.couches = { corps: couche("corps", this.svg), faits: couche("faits", this.svg), points: couche("points", this.svg), aide: couche("aide", this.dessus), demo: couche("demo", this.dessus) };
    this.cv = h("canvas", { class: "pl-encre", "aria-hidden": "true" }) as HTMLCanvasElement;
    this.el = h("div", { class: "planche", role: "img", "aria-label": opts.label ?? "Le modèle, à tracer au doigt" }, this.svg, this.cv, this.dessus);
    this.doigt = new Doigt(this.el, {
      vers: (e) => this.versRepere(e),
      actif: () => this.actif && !!this.glyphe,
      preferer: (p, info, actuel, quand) => this.preferer(p, info, actuel, quand),
      debut: (t) => { this.enCours = t; this.onDebut?.(); this.peindre(t, true); },
      point: (t, a, b) => { this.segment(t, a, b); this.onPoint?.(b); },
      fin: (t) => { this.enCours = null; this.leve(t); },
      // un trait annulé (paume remplacée par le doigt, ou trait coupé par le système) : gardé pour l'essai, sans encre
      annule: (t) => { this.enCours = null; if (this.glyphe) this.tous.push({ trait: t, loin: false, annule: true }); this.repeindre(); },
      annulerSiCoupe: true,
    });
    if (typeof ResizeObserver !== "undefined") { this.ro = new ResizeObserver(() => this.ajuster()); this.ro.observe(this.el); }
    requestAnimationFrame(() => this.ajuster());
  }
  detruire() { this.ro?.disconnect(); this.doigt.detruire(); this.actif = false; }

  // ---------- Modèle ----------
  /** Montre un caractère (et efface l'encre précédente). Une démonstration en cours s'arrête. */
  montrer(g: Glyphe, guide: Guide = "fort") {
    this.arreterDemo();
    this.glyphe = g; this.guide = guide;
    const c = g.cadre ?? CADRE_PLANCHE;
    if (c.l !== this.cadre.l || c.h !== this.cadre.h || c.x !== this.cadre.x || c.y !== this.cadre.y) {
      this.cadre = c;
      for (const v of [this.svg, this.dessus]) v.setAttribute("viewBox", `${c.x} ${c.y} ${c.l} ${c.h}`);
      this.el.style.aspectRatio = `${c.l} / ${c.h}`;
      this.px = 0;
      requestAnimationFrame(() => this.ajuster());
    }
    this.encre = []; this.tous = []; this.ordre = []; this.note = null;
    this.faits = g.prims.map(() => false);
    this.morceaux = g.prims.map((p) => (g.cursive ? [false] : echantillon(p).morceaux.map(() => false)));
    this.doigt.lacher(); this.enCours = null;
    this.dessinerModele();
    this.repeindre();
  }
  /** Le guide change (plus fort après un indice, par exemple) sans effacer l'encre. */
  changerGuide(guide: Guide) { this.guide = guide; this.dessinerModele(); }
  /** Retire le dernier trait d'encre (écriture libre : la gomme de l'enfant). */
  retirerDernier() { if (this.encre.pop()) this.repeindre(); }
  /** Efface l'encre et recommence le caractère. */
  effacer() { if (this.glyphe) this.montrer(this.glyphe, this.guide); }
  /** Des traits ont été faits en petits bouts : leur encre s'efface, celle des traits réussis reste. */
  effacerReste() {
    const g = this.glyphe;
    if (!g) return;
    this.encre = this.encre.filter((t) => {
      // le trait du modèle que cette encre longe le mieux
      const parts = g.prims.map((p) => precisionTrait({ ...g, prims: [p] }, t.pts, this.tolEff));
      return this.faits[parts.indexOf(Math.max(...parts))];
    });
    this.morceaux = this.morceaux.map((l, i) => (this.faits[i] ? l : l.map(() => false)));
    this.repeindre();
    this.dessinerModele();
  }
  /** La planche ne prend plus l'encre, même après une démonstration en cours (le caractère est réussi, par exemple). */
  desactiver() { this.actif = false; if (this.actifAvantDemo !== null) this.actifAvantDemo = false; }
  /** Une démonstration est-elle en cours ? */
  get enDemo(): boolean { return this.actifAvantDemo !== null; }
  /** Arrête la démonstration en cours : son crayon s'efface, la planche reprend son état d'avant. */
  arreterDemo() {
    this.jeton++;
    this.couches.demo.replaceChildren();
    if (this.actifAvantDemo !== null) { this.actif = this.actifAvantDemo; this.actifAvantDemo = null; }
  }
  /** Le prochain trait à faire, dans l'ordre du modèle. */
  prochain(): number { return this.faits.findIndex((f) => !f); }
  /** Où reprendre : au début du prochain trait, ou de son premier morceau pas encore fait (au coin où le doigt s'est levé). */
  private reprise(): { pt: Pt; dir: Pt } | null {
    const k = this.prochain();
    return k < 0 || !this.glyphe ? null : depart(this.glyphe.prims[k], Math.max(0, this.morceaux[k]?.findIndex((f) => !f) ?? 0));
  }
  /** Les morceaux d'un trait déjà faits (ou pas), en chemins à dessiner. */
  private cheminsDe(i: number, faits: boolean): string[] {
    const p = this.glyphe!.prims[i], l = this.morceaux[i] ?? [];
    if (p.t === "dot" || l.length < 2) return this.faits[i] === faits ? [primD(p)] : [];
    const e = echantillon(p);
    return e.morceaux.filter((_, j) => (this.faits[i] || l[j]) === faits).map(([a, b]) => `M${e.pts.slice(a, b + 1).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")}`);
  }

  private dessinerModele() {
    const g = this.glyphe;
    const { corps, faits, points, aide } = this.couches;
    for (const c of [corps, faits, points, aide]) c.replaceChildren();
    if (!g) return;
    const k = this.prochain();
    const svg = (html: string) => { const x = document.createElementNS(NS, "g"); x.innerHTML = html; return x; };
    // les lignes d'écriture de la cursive, sous tout le reste (même sans guide : elles sont sur le cahier)
    if (g.lignes?.length) {
      corps.appendChild(svg(g.lignes.map((l) => `<line class="pl-ligne pl-ligne-${l.type}" x1="${this.cadre.x + 2}" x2="${this.cadre.x + this.cadre.l - 2}" y1="${l.y}" y2="${l.y}"/>`).join("")));
    }
    if (this.guide !== "aucun") {
      // le corps pâle : 12 unités pour les capitales ; pour la cursive, à la mesure de la lettre (sa boucle reste ouverte)
      const large = g.cursive ? Math.max(5, Math.min(12, Math.round((g.corps ?? 40) * 0.22 * 10) / 10)) : 12;
      const corpsG = svg(g.prims.map((p) => (p.t === "dot" ? `<circle cx="${p.x}" cy="${p.y}" r="${(large * 0.35).toFixed(1)}"/>` : `<path d="${primD(p)}"/>`)).join(""));
      corpsG.setAttribute("stroke-width", String(large));
      corps.appendChild(corpsG);
    }
    // sans guide, les traits faits ne se peignent pas : ils montreraient le modèle
    if (this.guide !== "aucun") {
      const fg = svg(g.prims.map((p, i) => (p.t === "dot" ? (this.faits[i] ? `<circle cx="${p.x}" cy="${p.y}" r="3.4" fill="${this.couleurFait}"/>` : "")
        : this.cheminsDe(i, true).map((d) => `<path d="${d}" stroke="${this.couleurFait}"/>`).join(""))).join(""));
      if (g.cursive) fg.setAttribute("stroke-width", String(Math.round(this.largeurEncre() * 1.7 * 10) / 10));
      faits.appendChild(fg);
    }
    if (this.guide === "fort") {
      points.appendChild(svg(g.prims.map((p, i) => (p.t === "dot" ? "" : this.cheminsDe(i, false).map((d) => `<path class="${i === k ? "pl-courant" : ""}" d="${d}"/>`).join(""))).join("")));
    }
    if (k >= 0 && this.guide !== "aucun") {
      const p = g.prims[k];
      if (p.t === "dot") aide.appendChild(svg(`<circle class="pl-depart" cx="${p.x}" cy="${p.y}" r="3.6"/>`));
      else {
        const d = this.reprise()!;
        const fleches = this.guide === "fort" ? reperes(p, g.cursive, this.morceaux[k]).map(fleche).join("") : "";
        aide.appendChild(svg(`${fleches}<circle class="pl-depart" cx="${d.pt[0]}" cy="${d.pt[1]}" r="4"/>`));
      }
    }
  }

  // ---------- Démonstration : un crayon suit les traits à faire, dans l'ordre ----------
  // Pendant la démonstration, la planche ne prend pas l'encre ; à la fin, elle reprend l'état d'avant. Une nouvelle
  // démonstration, un autre caractère ou « effacer » arrêtent celle en cours (jeton). Rend vrai si elle est allée au bout.
  async demo(seulement?: number[]): Promise<boolean> {
    const g = this.glyphe;
    if (!g) return false;
    const avant = this.actifAvantDemo ?? this.actif;
    this.arreterDemo();
    const jeton = this.jeton;
    this.actifAvantDemo = avant;
    this.actif = this.tracerPendantDemo && avant;
    const vivant = () => this.jeton === jeton && this.glyphe === g;
    const demo = this.couches.demo;
    const aFaire = g.prims.map((_, i) => i).filter((i) => (seulement ? seulement.includes(i) : !this.faits[i]));
    for (const i of aFaire) {
      if (!vivant()) return false;
      const p = g.prims[i];
      const pts = echantillon(p).pts;
      const trace = document.createElementNS(NS, "path");
      trace.setAttribute("class", "pl-demo-trait");
      demo.appendChild(trace);
      if (reduit() || p.t === "dot") {
        // sans animation : le trait entier apparaît, un instant
        trace.setAttribute("d", p.t === "dot" ? `M${p.x} ${p.y} L${p.x + 0.01} ${p.y}` : primD(p));
        await attendre(650);
        if (!vivant()) return false;
        continue;
      }
      const crayon = document.createElementNS(NS, "circle");
      crayon.setAttribute("r", "3.4"); crayon.setAttribute("class", "pl-crayon");
      demo.appendChild(crayon);
      const ms = Math.min(1700, 500 + echantillon(p).longueur * 11);
      const t0 = performance.now();
      await new Promise<void>((res) => {
        const tick = () => {
          if (!vivant()) return res();
          const u = Math.min(1, (performance.now() - t0) / ms);
          const n = Math.max(1, Math.round(u * (pts.length - 1)));
          trace.setAttribute("d", `M${pts.slice(0, n + 1).map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L")}`);
          crayon.setAttribute("cx", String(pts[n][0])); crayon.setAttribute("cy", String(pts[n][1]));
          if (u < 1) requestAnimationFrame(tick); else res();
        };
        requestAnimationFrame(tick);
      });
      crayon.remove();
      if (!vivant()) return false;
      await attendre(200);
    }
    if (!vivant()) return false;
    await attendre(350);
    if (!vivant()) return false;
    this.arreterDemo();
    return true;
  }

  // ---------- Le doigt ----------
  private versRepere(e: PointerEvent): Pt {
    // l'intérieur de la planche, sans sa bordure : le dessin et l'encre le couvrent exactement
    const r = this.el.getBoundingClientRect();
    const bx = this.el.clientWidth ? this.el.clientLeft : 0, by = this.el.clientHeight ? this.el.clientTop : 0;
    const l = this.el.clientWidth || r.width || 1, hh = this.el.clientHeight || r.height || 1;
    const c = this.cadre;
    const x = c.x + ((e.clientX - r.left - bx) / l) * c.l;
    const y = c.y + ((e.clientY - r.top - by) / hh) * c.h;
    const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    return [Math.round(borne(x, c.x, c.x + c.l) * 10) / 10, Math.round(borne(y, c.y, c.y + c.h) * 10) / 10];
  }
  // Un deuxième contact se pose pendant un trait : le suivre à la place du premier ? Jamais s'il ne se pose pas sur un
  // trait à faire. Quand les deux tailles sont connues, une paume ne gagne jamais, et un doigt gagne contre une paume.
  // Sinon (Safari peut ne pas donner la taille) : le premier contact, s'il est loin du modèle, est une paume posée à
  // côté ou un doigt qui s'égare ; s'il trace sur le modèle, on le garde ; s'il est posé sur le modèle sans bouger, on
  // ne le quitte que pour un doigt posé au point vert du prochain trait (là où il n'est pas lui-même).
  private preferer(p: Pt, info: InfoDoigt, actuel: TraitDoigt, _quand: number): boolean {
    const g = this.glyphe;
    if (!g) return false;
    if (this.libre) {
      // écriture libre : pas de modèle pour départager ; seule la taille compte (un doigt gagne contre une paume)
      const a = actuel.info.largeur, b = info.largeur;
      return a > 0 && b > 0 && a >= PAUME.LARGEUR && a >= b * PAUME.RAPPORT;
    }
    const restants = g.prims.map((_, i) => i).filter((i) => !this.faits[i]);
    const tol = this.tolEff;
    if (!restants.length || distanceAuModele(g, p, restants) > tol * 1.6) return false;
    const a = actuel.info.largeur, b = info.largeur;
    if (a > 0 && b > 0) {
      if (b >= PAUME.LARGEUR && b >= a * PAUME.RAPPORT) return false;
      if (a >= PAUME.LARGEUR && a >= b * PAUME.RAPPORT) return true;
    }
    if (precisionTrait(g, actuel.pts, tol) < SEUIL_LOIN) return true;
    const p0 = actuel.pts[0];
    if (actuel.pts.some((q) => Math.hypot(q[0] - p0[0], q[1] - p0[1]) >= IMMOBILE)) return false;
    const dep = this.reprise()?.pt;
    if (!dep) return false;
    const pres = (q: Pt) => Math.hypot(q[0] - dep[0], q[1] - dep[1]) <= tol * 1.6;
    return pres(p) && !pres(actuel.pts[0]);
  }
  private leve(t: TraitDoigt) {
    const g = this.glyphe;
    if (!g) return;
    if (this.libre) {
      // écriture libre : l'encre reste, sans note (on lira le nombre à la fin)
      this.tous.push({ trait: t, loin: false });
      this.encre.push(t);
      this.onTrait?.({ trait: t, loin: false, note: null, nouveaux: [], avance: false, fini: false });
      return;
    }
    const morceaux = this.utile ? this.utile(t.pts) : [t.pts], poids = (morceaux ?? []).reduce((n, m) => n + m.length, 0);
    const loin = !morceaux || (poids > 0 && morceaux.reduce((n, m) => n + precisionTrait(g, m, this.tolEff) * m.length, 0) / poids < SEUIL_LOIN);
    this.tous.push({ trait: t, loin });
    if (loin) {
      // trop loin du modèle : il s'efface doucement
      setTimeout(() => this.repeindre(), 250);
      this.onTrait?.({ trait: t, loin, note: this.note, nouveaux: [], avance: false, fini: false });
      return;
    }
    this.encre.push(t);
    const note = noter(g, this.encre.flatMap((x) => (this.utile ? this.utile(x.pts) ?? [] : [x.pts])), this.tolEff, this.need);
    this.note = note;
    const nouveaux: number[] = [];
    let avance = false;
    note.faits.forEach((f, i) => { if (f && !this.faits[i]) { this.faits[i] = true; this.ordre.push(i); nouveaux.push(i); avance = true; } });
    note.morceaux.forEach((l, i) => l.forEach((f, j) => { if (f && !this.morceaux[i][j]) { this.morceaux[i][j] = true; avance = true; } }));
    if (avance) this.dessinerModele();
    const fini = this.faits.every(Boolean);
    this.onTrait?.({ trait: t, loin: false, note, nouveaux, avance, fini });
  }

  // ---------- L'encre ----------
  private ajuster() {
    const l = this.el.clientWidth;
    if (!l) return;
    const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    const px = Math.round(l * dpr);
    if (px === this.px) return;
    // la toile a la forme du cadre : px de large, et autant d'unités en hauteur qu'en largeur
    this.px = px; this.cv.width = px; this.cv.height = Math.round((px * this.cadre.h) / this.cadre.l);
    this.repeindre();
  }
  private ctx() {
    const c = this.cv.getContext?.("2d");
    if (!c) return null;
    c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#273043"; c.fillStyle = "#273043";
    c.lineWidth = (this.px / this.cadre.l) * this.largeurEncre();
    return c;
  }
  /** l'épaisseur de l'encre : 5,2 unités ; pour la cursive, à la mesure de la lettre (3,6 pour un corps de 40) */
  private largeurEncre(): number { return this.trait ?? (this.glyphe?.cursive ? Math.max(2.4, Math.min(4.2, (this.glyphe.corps ?? 40) * 0.09)) : 5.2); }
  private xy(p: Pt): [number, number] { const k = this.px / this.cadre.l; return [(p[0] - this.cadre.x) * k, (p[1] - this.cadre.y) * k]; }
  private peindre(t: TraitDoigt, seulDebut = false) {
    const c = this.ctx();
    if (!c || !t.pts.length) return;
    const [x0, y0] = this.xy(t.pts[0]);
    c.beginPath(); c.arc(x0, y0, c.lineWidth / 2, 0, Math.PI * 2); c.fill();
    if (seulDebut || t.pts.length < 2) return;
    c.beginPath(); c.moveTo(x0, y0);
    for (const p of t.pts.slice(1)) { const [x, y] = this.xy(p); c.lineTo(x, y); }
    c.stroke();
  }
  private segment(_t: TraitDoigt, a: Pt, b: Pt) {
    const c = this.ctx();
    if (!c) return;
    const [x0, y0] = this.xy(a), [x1, y1] = this.xy(b);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  private repeindre() {
    const c = this.ctx();
    if (!c) return;
    c.clearRect(0, 0, this.cv.width, this.cv.height);
    for (const t of this.encre) this.peindre(t);
    if (this.enCours) this.peindre(this.enCours);
  }
}

function fleche(o: { pt: Pt; dir: Pt }): string {
  const a = (Math.atan2(o.dir[1], o.dir[0]) * 180) / Math.PI;
  return `<path class="pl-fleche" d="M-2.8 -3.3 L2.6 0 L-2.8 3.3" transform="translate(${o.pt[0].toFixed(1)} ${o.pt[1].toFixed(1)}) rotate(${a.toFixed(0)})"/>`;
}
const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const PLANCHE_CSS = `
.planche{position:relative;aspect-ratio:1;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  background:linear-gradient(180deg,#FFFFFF 0%,var(--papier,#FFFDF8) 100%);border:max(2px,calc(var(--u,1px) * 3)) solid var(--bord,#E8DCC6);
  border-radius:var(--rayon-grand,28px);box-shadow:var(--ombre-douce,0 4px 14px rgba(39,48,67,.08))}
.planche .pl-svg,.planche .pl-encre{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.pl-corps{fill:#EFE4D2;stroke:#EFE4D2;stroke-width:12;stroke-linecap:round;stroke-linejoin:round}
.pl-ligne{stroke:#C9D6E6;stroke-width:.6;stroke-linecap:butt}
.pl-ligne-ligne,.pl-ligne-corps{stroke:#8FA6C2;stroke-width:.8}
.pl-corps path{fill:none}
/* contrastes sur le corps pâle (#EFE4D2) : trait fait 3,2:1, petits points 3,3:1 et 5:1, point vert 3,8:1 (au moins 3:1) */
.pl-faits{fill:none;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}
.pl-points{fill:none;stroke:#8C7A5E;stroke-width:1.7;stroke-dasharray:0.1 4.2;stroke-linecap:round}
.pl-points .pl-courant{stroke:#6E5D47;stroke-width:2.1}
.pl-fleche{fill:none;stroke:#6E5D47;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.pl-depart{fill:#23824A;stroke:#FFFFFF;stroke-width:1.3}
.pl-demo-trait{fill:none;stroke:#FF7F50;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;opacity:.85}
.pl-crayon{fill:#FF7F50;stroke:#FFFFFF;stroke-width:1}
`;
