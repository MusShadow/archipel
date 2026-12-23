// Brique « doigt » (livraison 6, lot 1) : suit un seul doigt sur une surface, avec tous ses points (y compris ceux que
// le navigateur regroupe entre deux images), et note comment il touche (type, taille du contact, pression) pour
// l'essai du tracé. Partagée par les dessins pas à pas, le miroir et les tracés des lettres et des chiffres.
//
// Une paume posée la première ne doit pas devenir le trait : quand un deuxième doigt se pose pendant un trait, la
// surface demande (preferer) s'il vaut mieux suivre ce nouveau doigt ; si oui, le premier trait est annulé. La taille
// du contact est la plus grande vue pendant le trait (une paume s'élargit en s'appuyant).
// Un trait coupé par le système (pointercancel) finit comme un doigt levé, ou s'annule si la surface le demande
// (annulerSiCoupe). La capture perdue sans doigt levé (la garde des doubles appuis avale parfois le pointerup) finit
// toujours le trait. Un nouveau premier doigt alors qu'un trait au doigt est en cours veut dire que le doigt précédent
// est parti sans qu'on le voie : son trait finit, et le nouveau commence (un trait au crayon, lui, continue).
export type Pt = [number, number];
export interface InfoDoigt { type: string; largeur: number; hauteur: number; pression: number; primaire: boolean }
export interface TraitDoigt { pts: Pt[]; /** temps de chaque point (ms, depuis le début du trait) */ t: number[]; debut: number; info: InfoDoigt }
export interface OptionsDoigt {
  /** Le point du repère de la surface sous le doigt. */
  vers(e: PointerEvent): Pt;
  /** La surface accepte-t-elle un trait maintenant, là où ce doigt se pose ? */
  actif(e: PointerEvent): boolean;
  /** Un deuxième doigt se pose pendant un trait : faut-il le suivre à sa place ? (le trait en cours est alors annulé)
   *  `quand` : l'heure de l'événement, à comparer à `actuel.debut`. */
  preferer?(nouveau: Pt, info: InfoDoigt, actuel: TraitDoigt, quand: number): boolean;
  debut?(t: TraitDoigt): void;
  point?(t: TraitDoigt, a: Pt, b: Pt): void;
  fin?(t: TraitDoigt): void;
  annule?(t: TraitDoigt): void;
  /** Distance minimale entre deux points gardés (dans le repère). */
  pas?: number;
  /** Un trait coupé par le système (pointercancel) s'annule, au lieu de finir comme un doigt levé. */
  annulerSiCoupe?: boolean;
}
export const infoDe = (e: PointerEvent): InfoDoigt => ({
  type: e.pointerType || "mouse", largeur: Math.round(e.width || 0), hauteur: Math.round(e.height || 0),
  pression: Math.round((e.pressure || 0) * 100) / 100, primaire: e.isPrimary !== false,
});

/** Une main posée qui ne bouge pas (la paume, un pouce) : le doigt qui arrive ensuite est le bon (voir OptionsDoigt.preferer). */
export const mainPosee = (t: TraitDoigt, quand: number) => quand - t.debut > 250 && Math.hypot(t.pts[t.pts.length - 1][0] - t.pts[0][0], t.pts[t.pts.length - 1][1] - t.pts[0][1]) < 14;

export class Doigt {
  private pid: number | null = null;
  private cur: TraitDoigt | null = null;
  private readonly ecoute: [string, EventListener][] = [];
  constructor(private el: HTMLElement | SVGElement, private o: OptionsDoigt) {
    const on = (type: string, f: (e: PointerEvent) => void) => { const g = f as EventListener; el.addEventListener(type, g); this.ecoute.push([type, g]); };
    on("pointerdown", (e) => this.pose(e));
    on("pointermove", (e) => this.bouge(e));
    on("pointerup", (e) => this.leve(e, false));
    on("pointercancel", (e) => this.leve(e, true));
    on("lostpointercapture", (e) => this.leve(e, false));
  }
  /** Un trait est-il en cours ? */
  get enCours(): boolean { return this.cur !== null; }
  detruire() { for (const [t, f] of this.ecoute) this.el.removeEventListener(t, f); this.ecoute.length = 0; this.pid = null; this.cur = null; }
  /** Abandonne le trait en cours sans le finir (l'écran change, par exemple). */
  lacher() { this.pid = null; this.cur = null; }

  private commencer(e: PointerEvent) {
    this.pid = e.pointerId;
    try { (this.el as Element & { setPointerCapture?(id: number): void }).setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    this.cur = { pts: [this.o.vers(e)], t: [0], debut: e.timeStamp || performance.now(), info: infoDe(e) };
    this.o.debut?.(this.cur);
  }
  private pose(e: PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (this.pid !== null && this.cur && e.pointerId !== this.pid && e.pointerType === "touch" && e.isPrimary && this.cur.info.type === "touch") {
      // aucun autre doigt n'est posé (sinon celui-ci ne serait pas le premier) : le précédent est parti sans qu'on le voie
      const t = this.cur;
      this.cur = null; this.pid = null;
      this.o.fin?.(t);
    }
    if (this.pid !== null && this.cur) {
      // un deuxième doigt : la surface choisit lequel suivre (la paume posée la première ne doit pas gagner)
      if (e.pointerId !== this.pid && this.o.preferer?.(this.o.vers(e), infoDe(e), this.cur, e.timeStamp || performance.now())) {
        e.preventDefault();
        const ancien = this.cur;
        try { (this.el as Element & { releasePointerCapture?(id: number): void }).releasePointerCapture?.(this.pid); } catch { /* ignore */ }
        this.pid = null; this.cur = null;
        this.o.annule?.(ancien);
        this.commencer(e);
      }
      return;
    }
    if (!this.o.actif(e)) return;
    e.preventDefault();
    this.commencer(e);
  }
  private bouge(e: PointerEvent) {
    if (e.pointerId !== this.pid || !this.cur) return;
    const pas = this.o.pas ?? 0.35;
    const info = this.cur.info;
    info.largeur = Math.max(info.largeur, Math.round(e.width || 0));
    info.hauteur = Math.max(info.hauteur, Math.round(e.height || 0));
    const evs = (e as PointerEvent & { getCoalescedEvents?(): PointerEvent[] }).getCoalescedEvents?.();
    for (const ev of evs && evs.length ? evs : [e]) {
      const p = this.o.vers(ev), last = this.cur.pts[this.cur.pts.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < pas) continue;
      this.cur.pts.push(p);
      this.cur.t.push(Math.max(0, Math.round((ev.timeStamp || performance.now()) - this.cur.debut)));
      this.o.point?.(this.cur, last, p);
    }
  }
  private leve(e: PointerEvent, coupe: boolean) {
    if (e.pointerId !== this.pid || !this.cur) return;
    const t = this.cur;
    this.cur = null; this.pid = null;
    if (coupe && this.o.annulerSiCoupe) this.o.annule?.(t);
    else this.o.fin?.(t);
  }
}
