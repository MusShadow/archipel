import { afterAll, describe, expect, test } from "bun:test";

// Livraison 6, lot 1 : la brique « doigt » (un seul doigt suivi, la paume écartée), la planche de tracé et la page
// cachée de l'essai du tracé (#essai-trace). Le parcours tests/e2e/essai_trace.py trace au doigt dans Chrome.
// Ces tests demandent un DOM simulé (happy-dom) : sautés sans lui.
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { Doigt } = await import("../src/doigt");
const { PlancheTrace, CADRE_PLANCHE } = await import("../src/screens/planche");
const { glyphe, echantillon } = await import("../src/traces");
type Pt = [number, number];

let horloge = 1000;
function evt(el: Element, type: string, x: number, y: number, o: { id?: number; largeur?: number; premier?: boolean } = {}) {
  const e = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: o.id ?? 1, isPrimary: o.premier ?? (o.id ?? 1) === 1, pointerType: "touch",
    button: 0, clientX: x, clientY: y, width: o.largeur ?? 20, height: o.largeur ?? 20 });
  Object.defineProperty(e, "timeStamp", { value: (horloge += 16) });
  el.dispatchEvent(e);
}
/** Un trait au doigt, de point en point (coordonnées de l'écran). */
function trait(el: Element, pts: Pt[], id = 1) {
  evt(el, "pointerdown", pts[0][0], pts[0][1], { id });
  for (const p of pts.slice(1)) evt(el, "pointermove", p[0], p[1], { id });
  evt(el, "pointerup", pts[pts.length - 1][0], pts[pts.length - 1][1], { id });
}
// La planche mesure 116 px : un pixel de l'écran vaut une unité du repère (qui commence à -8).
function poser(p: InstanceType<typeof PlancheTrace>) {
  document.body.appendChild(p.el);
  p.el.getBoundingClientRect = () => ({ left: 0, top: 0, width: CADRE_PLANCHE.l, height: CADRE_PLANCHE.l, right: CADRE_PLANCHE.l, bottom: CADRE_PLANCHE.l, x: 0, y: 0, toJSON() {} }) as DOMRect;
}
const ecran = (q: Pt): Pt => [q[0] - CADRE_PLANCHE.x, q[1] - CADRE_PLANCHE.y];
const traitDuModele = (c: string, i: number) => echantillon(glyphe(c)!.prims[i]).pts.map(ecran);

describe("la brique doigt", () => {
  withDom("suit un seul doigt : ses points, leurs temps, sa taille de contact ; un autre doigt posé en même temps est ignoré", () => {
    const el = document.createElement("div");
    const fins: { pts: Pt[]; t: number[]; info: { largeur: number; type: string } }[] = [];
    new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => true, fin: (t) => fins.push(t) });
    evt(el, "pointerdown", 10, 10, { id: 1, largeur: 18 });
    evt(el, "pointermove", 20, 10, { id: 1, largeur: 18 });
    evt(el, "pointerdown", 90, 90, { id: 2 }); // un deuxième doigt
    evt(el, "pointermove", 95, 95, { id: 2 });
    evt(el, "pointerup", 95, 95, { id: 2 });
    evt(el, "pointermove", 30, 10, { id: 1, largeur: 18 });
    evt(el, "pointerup", 30, 10, { id: 1 });
    expect(fins).toHaveLength(1);
    expect(fins[0].pts).toEqual([[10, 10], [20, 10], [30, 10]]);
    expect(fins[0].t[0]).toBe(0);
    expect(fins[0].t[2]).toBeGreaterThan(fins[0].t[1]);
    expect(fins[0].info).toMatchObject({ largeur: 18, type: "touch" });
  });
  withDom("la surface peut préférer le deuxième doigt : le premier trait est annulé, le nouveau est suivi", () => {
    const el = document.createElement("div");
    const fins: Pt[][] = [], annules: Pt[][] = [];
    new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => true, preferer: (p) => p[0] < 50, fin: (t) => fins.push(t.pts), annule: (t) => annules.push(t.pts) });
    evt(el, "pointerdown", 90, 90, { id: 1, largeur: 60 }); // la paume, posée la première
    evt(el, "pointerdown", 10, 10, { id: 2 }); // le doigt, sur le modèle
    evt(el, "pointermove", 10, 30, { id: 2 });
    evt(el, "pointermove", 92, 92, { id: 1 }); // la paume bouge : plus suivie
    evt(el, "pointerup", 10, 30, { id: 2 });
    evt(el, "pointerup", 92, 92, { id: 1 });
    expect(annules).toEqual([[[90, 90]]]);
    expect(fins).toEqual([[[10, 10], [10, 30]]]);
  });
  withDom("la taille du contact est la plus grande vue pendant le trait (une paume s'élargit en s'appuyant)", () => {
    const el = document.createElement("div");
    const fins: { info: { largeur: number; hauteur: number } }[] = [];
    new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => true, fin: (t) => fins.push(t) });
    evt(el, "pointerdown", 10, 10, { largeur: 24 });
    evt(el, "pointermove", 12, 10, { largeur: 70 });
    evt(el, "pointermove", 14, 10, { largeur: 50 });
    evt(el, "pointerup", 14, 10, { largeur: 50 });
    expect(fins[0].info).toMatchObject({ largeur: 70, hauteur: 70 });
  });
  withDom("un trait coupé par le système s'annule si la surface le demande ; sinon il finit comme un doigt levé", () => {
    for (const annulerSiCoupe of [true, false]) {
      const el = document.createElement("div");
      let fins = 0, annules = 0;
      new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => true, annulerSiCoupe, fin: () => fins++, annule: () => annules++ });
      evt(el, "pointerdown", 10, 10);
      evt(el, "pointermove", 10, 30);
      evt(el, "pointercancel", 10, 30);
      expect({ annulerSiCoupe, fins, annules }).toEqual({ annulerSiCoupe, fins: annulerSiCoupe ? 0 : 1, annules: annulerSiCoupe ? 1 : 0 });
    }
  });
  withDom("un nouveau premier doigt alors qu'un trait est en cours : le doigt d'avant est parti, son trait finit", () => {
    const el = document.createElement("div");
    const fins: Pt[][] = [];
    new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => true, fin: (t) => fins.push(t.pts) });
    evt(el, "pointerdown", 10, 10, { id: 1 });
    evt(el, "pointermove", 10, 30, { id: 1 });
    // le pointerup du doigt 1 s'est perdu ; le doigt 3 se pose, seul sur l'écran (donc premier)
    evt(el, "pointerdown", 50, 50, { id: 3, premier: true });
    evt(el, "pointermove", 50, 70, { id: 3 });
    evt(el, "pointerup", 50, 70, { id: 3 });
    expect(fins).toEqual([[[10, 10], [10, 30]], [[50, 50], [50, 70]]]);
  });
  withDom("un toucher pendant un trait au crayon ne le coupe pas (le premier doigt se compte à part du crayon)", () => {
    const el = document.createElement("div");
    const fins: Pt[][] = [];
    new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => true, fin: (t) => fins.push(t.pts) });
    const crayon = (type: string, x: number, y: number) => el.dispatchEvent(Object.assign(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: "pen", button: 0, clientX: x, clientY: y }), {}));
    crayon("pointerdown", 10, 10);
    crayon("pointermove", 10, 30);
    evt(el, "pointerdown", 60, 60, { id: 1, premier: true, largeur: 60 }); // la paume : un premier doigt, pour les touchers
    crayon("pointermove", 10, 50);
    crayon("pointerup", 10, 50);
    expect(fins).toEqual([[[10, 10], [10, 30], [10, 50]]]);
  });
  withDom("la capture perdue sans doigt levé finit le trait, même quand la surface annule les traits coupés", () => {
    const el = document.createElement("div");
    let fins = 0, annules = 0;
    new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => true, annulerSiCoupe: true, fin: () => fins++, annule: () => annules++ });
    evt(el, "pointerdown", 10, 10);
    evt(el, "pointermove", 10, 30);
    evt(el, "lostpointercapture", 10, 30);
    expect({ fins, annules }).toEqual({ fins: 1, annules: 0 });
  });
  withDom("une surface inactive ne commence aucun trait", () => {
    const el = document.createElement("div");
    let n = 0;
    new Doigt(el, { vers: (e) => [e.clientX, e.clientY], actif: () => false, debut: () => n++ });
    trait(el, [[1, 1], [5, 5]]);
    expect(n).toBe(0);
  });
});

describe("la planche de tracé", () => {
  withDom("montre le modèle : corps du caractère, petits points du trait à faire, point vert à son début, flèche", () => {
    const p = new PlancheTrace();
    poser(p);
    p.montrer(glyphe("L")!, "fort");
    expect(p.el.getAttribute("role")).toBe("img");
    expect(p.el.querySelectorAll(".pl-corps path")).toHaveLength(2);
    expect(p.el.querySelectorAll(".pl-points path")).toHaveLength(2);
    expect(p.el.querySelectorAll(".pl-points .pl-courant")).toHaveLength(1);
    const dep = p.el.querySelector(".pl-depart")!;
    expect([Number(dep.getAttribute("cx")), Number(dep.getAttribute("cy"))]).toEqual([34, 12]);
    expect(p.el.querySelectorAll(".pl-fleche").length).toBeGreaterThan(0);
    p.changerGuide("aucun");
    expect(p.el.querySelectorAll(".pl-corps path, .pl-points path, .pl-depart")).toHaveLength(0);
    p.detruire();
  });
  withDom("chaque trait du modèle suivi devient plein ; le dernier finit le caractère", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("L")!, "fort");
    const evs: { nouveaux: number[]; fini: boolean; loin: boolean }[] = [];
    p.onTrait = (e) => evs.push(e);
    trait(p.el, traitDuModele("L", 0));
    expect(evs[0]).toMatchObject({ nouveaux: [0], fini: false, loin: false });
    expect(p.el.querySelectorAll(".pl-faits path")).toHaveLength(1);
    // le point vert passe au trait suivant
    const dep = p.el.querySelector(".pl-depart")!;
    expect([Number(dep.getAttribute("cx")), Number(dep.getAttribute("cy"))]).toEqual([34, 88]);
    trait(p.el, traitDuModele("L", 1));
    expect(evs[1]).toMatchObject({ nouveaux: [1], fini: true });
    expect(p.ordre).toEqual([0, 1]);
    p.detruire();
  });
  // Relecture indépendante (29 décembre) : le N, le M, le V, le W, le Z et le K ne lèvent plus le doigt à leurs coins ; l'enfant
  // qui le lève quand même doit voir ce qui est fait, et où reprendre.
  withDom("le doigt levé à un coin (le N, la barre penchée faite) : ce morceau devient plein, le point vert et la flèche attendent au coin", () => {
    const p = new PlancheTrace(); poser(p);
    const evs: { nouveaux: number[]; avance: boolean; fini: boolean }[] = [];
    p.onTrait = (e) => evs.push({ nouveaux: e.nouveaux, avance: e.avance, fini: e.fini });
    p.montrer(glyphe("N")!, "fort"); p.actif = true;
    const depart = () => { const c = p.el.querySelector(".pl-depart")!; return [Number(c.getAttribute("cx")), Number(c.getAttribute("cy"))].map((n) => Math.round(n)); };
    const fleches = () => p.el.querySelectorAll(".pl-fleche").length;
    trait(p.el, traitDuModele("N", 0));
    expect(depart()).toEqual([28, 12]);
    expect(fleches()).toBe(2);
    const fin = traitDuModele("N", 1), [barre, montee] = echantillon(glyphe("N")!.prims[1]).morceaux.map(([a, b]) => fin.slice(a, b + 1));
    trait(p.el, barre);
    expect(p.faits).toEqual([true, false]);
    expect(p.morceaux).toEqual([[true], [true, false]]);
    // en bas à droite (à une unité près) : c'est là qu'on remonte
    expect(Math.hypot(depart()[0] - 72, depart()[1] - 88)).toBeLessThan(1.5);
    expect(fleches()).toBe(1);
    expect(p.el.querySelectorAll(".pl-faits path")).toHaveLength(2);
    expect(p.el.querySelectorAll(".pl-points path")).toHaveLength(1);
    trait(p.el, montee);
    expect(p.faits).toEqual([true, true]);
    expect(evs).toEqual([{ nouveaux: [0], avance: true, fini: false }, { nouveaux: [], avance: true, fini: false }, { nouveaux: [1], avance: true, fini: true }]);
    p.effacer();
    expect(p.morceaux).toEqual([[false], [false, false]]);
    expect(depart()).toEqual([28, 12]);
  });
  withDom("la moitié d'un trait sans coin ne fait rien avancer ; le guide léger montre aussi le coin, sans flèche", () => {
    const p = new PlancheTrace(); poser(p);
    p.montrer(glyphe("V")!, "leger"); p.actif = true;
    const v = traitDuModele("V", 0), [descente] = echantillon(glyphe("V")!.prims[0]).morceaux;
    trait(p.el, v.slice(0, Math.floor(descente[1] / 2)));
    expect(p.morceaux).toEqual([[false, false]]);
    trait(p.el, v.slice(0, descente[1] + 1));
    expect(p.morceaux).toEqual([[true, false]]);
    expect(Math.abs(Number(p.el.querySelector(".pl-depart")!.getAttribute("cy")) - 88)).toBeLessThan(1.5);
    expect(p.el.querySelectorAll(".pl-fleche")).toHaveLength(0);
  });
  withDom("un trait loin du modèle ne compte pas (il s'efface) ; l'ordre des traits n'est pas imposé", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("T")!, "fort");
    const evs: { nouveaux: number[]; fini: boolean; loin: boolean }[] = [];
    p.onTrait = (e) => evs.push(e);
    trait(p.el, [[100, 100], [104, 60], [100, 20]].map((q) => ecran(q as Pt)));
    expect(evs[0].loin).toBe(true);
    expect(p.encre).toHaveLength(0);
    trait(p.el, traitDuModele("T", 1)); // la barre d'abord
    trait(p.el, traitDuModele("T", 0));
    expect(evs[2]).toMatchObject({ fini: true });
    expect(p.ordre).toEqual([1, 0]);
    p.detruire();
  });
  withDom("une paume posée la première : le doigt qui se pose sur le trait à faire est suivi à sa place", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("I")!, "fort");
    const evs: { fini: boolean }[] = [];
    p.onTrait = (e) => evs.push(e);
    evt(p.el, "pointerdown", ...ecran([95, 95]), { id: 1, largeur: 70 }); // la paume, loin du I
    const pts = traitDuModele("I", 0);
    evt(p.el, "pointerdown", pts[0][0], pts[0][1], { id: 2, largeur: 18 });
    for (const q of pts.slice(1)) evt(p.el, "pointermove", q[0], q[1], { id: 2 });
    evt(p.el, "pointerup", ...pts[pts.length - 1], { id: 2 });
    evt(p.el, "pointerup", ...ecran([95, 95]), { id: 1 });
    expect(evs).toHaveLength(1);
    expect(evs[0].fini).toBe(true);
    p.detruire();
  });
  withDom("une paume posée après le doigt ne lui vole pas le trait (tailles connues)", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("L")!, "fort");
    const evs: { nouveaux: number[] }[] = [];
    p.onTrait = (e) => evs.push(e);
    const pts = traitDuModele("L", 0);
    evt(p.el, "pointerdown", ...pts[0], { id: 1, largeur: 18 });
    for (const q of pts.slice(1, 5)) evt(p.el, "pointermove", q[0], q[1], { id: 1, largeur: 18 });
    evt(p.el, "pointerdown", ...ecran([52, 88]), { id: 2, largeur: 70 }); // la paume, sur la barre du bas
    for (const q of pts.slice(5)) evt(p.el, "pointermove", q[0], q[1], { id: 1, largeur: 18 });
    evt(p.el, "pointerup", ...pts[pts.length - 1], { id: 1 });
    evt(p.el, "pointerup", ...ecran([52, 88]), { id: 2 });
    expect(evs).toHaveLength(1);
    expect(evs[0].nouveaux).toEqual([0]);
    expect(p.tous.filter((t) => t.annule)).toHaveLength(0);
    p.detruire();
  });
  withDom("sans taille de contact (Safari peut ne pas la donner) : un doigt qui trace sur le modèle garde son trait", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("L")!, "fort");
    const evs: { nouveaux: number[] }[] = [];
    p.onTrait = (e) => evs.push(e);
    const pts = traitDuModele("L", 0);
    evt(p.el, "pointerdown", ...pts[0], { id: 1, largeur: 0 });
    for (const q of pts.slice(1, 5)) evt(p.el, "pointermove", q[0], q[1], { id: 1, largeur: 0 });
    evt(p.el, "pointerdown", ...ecran([34, 70]), { id: 2, largeur: 0 }); // la paume, sur la barre verticale
    for (const q of pts.slice(5)) evt(p.el, "pointermove", q[0], q[1], { id: 1, largeur: 0 });
    evt(p.el, "pointerup", ...pts[pts.length - 1], { id: 1 });
    expect(evs.map((e) => e.nouveaux)).toEqual([[0]]);
    p.detruire();
  });
  withDom("sans taille de contact : une paume posée d'abord sur la lettre, puis le doigt au point vert, c'est le doigt qui trace", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("E")!, "fort");
    const evs: { nouveaux: number[] }[] = [];
    p.onTrait = (e) => evs.push(e);
    evt(p.el, "pointerdown", ...ecran([46, 52]), { id: 1, largeur: 0 }); // la paume, sur la barre du milieu
    evt(p.el, "pointermove", ...ecran([46.5, 52]), { id: 1, largeur: 0 });
    const pts = traitDuModele("E", 0);
    evt(p.el, "pointerdown", ...pts[0], { id: 2, largeur: 0 });
    for (const q of pts.slice(1)) evt(p.el, "pointermove", q[0], q[1], { id: 2, largeur: 0 });
    evt(p.el, "pointerup", ...pts[pts.length - 1], { id: 2 });
    evt(p.el, "pointerup", ...ecran([46.5, 52]), { id: 1 });
    expect(evs.map((e) => e.nouveaux)).toEqual([[0]]);
    // la paume est gardée pour l'essai, marquée « annulée », sans encre
    expect(p.tous.filter((t) => t.annule)).toHaveLength(1);
    expect(p.encre).toHaveLength(1);
    p.detruire();
  });
  withDom("sans taille de contact : une paume qui frémit sur la lettre ne garde pas la main face au doigt posé au point vert", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("E")!, "fort");
    const evs: { nouveaux: number[] }[] = [];
    p.onTrait = (e) => evs.push(e);
    evt(p.el, "pointerdown", ...ecran([46, 52]), { id: 1, largeur: 0 });
    for (let k = 0; k < 30; k++) evt(p.el, "pointermove", ...ecran([46 + (k % 2 ? 0.6 : -0.6), 52 + (k % 3 ? 0.5 : -0.5)]), { id: 1, largeur: 0 });
    const pts = traitDuModele("E", 0);
    evt(p.el, "pointerdown", ...pts[0], { id: 2, largeur: 0 });
    for (const q of pts.slice(1)) evt(p.el, "pointermove", q[0], q[1], { id: 2, largeur: 0 });
    evt(p.el, "pointerup", ...pts[pts.length - 1], { id: 2 });
    expect(evs.map((e) => e.nouveaux)).toEqual([[0]]);
    p.detruire();
  });
  withDom("une paume qui s'élargit en s'appuyant, puis un doigt sur un trait à faire : le doigt est suivi", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("E")!, "fort");
    const evs: { nouveaux: number[] }[] = [];
    p.onTrait = (e) => evs.push(e);
    evt(p.el, "pointerdown", ...ecran([46, 52]), { id: 1, largeur: 24 });
    evt(p.el, "pointermove", ...ecran([47, 53]), { id: 1, largeur: 70 });
    const pts = traitDuModele("E", 0).slice(10); // le doigt se pose au milieu de la barre verticale
    evt(p.el, "pointerdown", ...pts[0], { id: 2, largeur: 18 });
    for (const q of pts.slice(1)) evt(p.el, "pointermove", q[0], q[1], { id: 2, largeur: 18 });
    evt(p.el, "pointerup", ...pts[pts.length - 1], { id: 2 });
    expect(p.tous.filter((t) => t.annule)).toHaveLength(1);
    expect(p.encre).toHaveLength(1);
    p.detruire();
  });
  withDom("un trait coupé par le système (pointercancel) s'efface et ne compte pas, mais reste noté pour l'essai", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("I")!, "fort");
    let n = 0;
    p.onTrait = () => n++;
    const pts = traitDuModele("I", 0);
    evt(p.el, "pointerdown", ...pts[0]);
    for (const q of pts.slice(1)) evt(p.el, "pointermove", q[0], q[1]);
    evt(p.el, "pointercancel", ...pts[pts.length - 1]);
    expect(n).toBe(0);
    expect(p.encre).toHaveLength(0);
    expect(p.tous).toHaveLength(1);
    expect(p.tous[0].annule).toBe(true);
    p.detruire();
  });
  withDom("sans guide, les traits faits ne se peignent pas en jaune (ils montreraient le modèle)", () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("L")!, "aucun");
    trait(p.el, traitDuModele("L", 0));
    expect(p.faits).toEqual([true, false]);
    expect(p.el.querySelectorAll(".pl-faits path")).toHaveLength(0);
    p.detruire();
  });
  withDom("désactiver pendant une démonstration : la planche reste inactive quand elle finit", async () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("I")!, "fort");
    const d = p.demo();
    p.desactiver();
    p.arreterDemo();
    await d;
    expect(p.actif).toBe(false);
    p.detruire();
  });
  withDom("la démonstration dit si elle est allée au bout", async () => {
    const p = new PlancheTrace(); poser(p);
    p.montrer(glyphe("I")!, "fort"); p.actif = true;
    const coupee = p.demo();
    p.effacer();
    expect(await coupee).toBe(false);
    expect(await p.demo()).toBe(true);
  });
  withDom("la démonstration : un autre caractère ou « effacer » l'arrêtent sans laisser de crayon ; la planche reprend son état", async () => {
    const p = new PlancheTrace();
    poser(p); p.actif = true;
    p.montrer(glyphe("L")!, "fort");
    const d = p.demo();
    expect(p.actif).toBe(false);
    expect(p.enDemo).toBe(true);
    await new Promise((r) => setTimeout(r, 60));
    p.montrer(glyphe("O")!, "fort");
    expect(p.el.querySelectorAll(".pl-demo *")).toHaveLength(0);
    expect(p.actif).toBe(true);
    await d;
    await new Promise((r) => setTimeout(r, 60));
    expect(p.el.querySelectorAll(".pl-demo *")).toHaveLength(0);
    // deux démonstrations de suite : à la fin de la seconde, la planche est de nouveau active
    p.demo(); const d2 = p.demo();
    await new Promise((r) => setTimeout(r, 60));
    p.effacer();
    expect(p.actif).toBe(true);
    await d2;
    expect(p.actif).toBe(true);
    p.detruire();
  });
  withDom("une planche inactive ne prend pas l'encre (pendant la démonstration, par exemple)", () => {
    const p = new PlancheTrace();
    poser(p);
    p.montrer(glyphe("I")!, "fort");
    let n = 0;
    p.onTrait = () => n++;
    trait(p.el, traitDuModele("I", 0));
    expect(n).toBe(0);
    p.detruire();
  });
});

describe("la page cachée de l'essai du tracé", () => {
  withDom("six lettres, quatre chiffres et six cursives, trois tolérances ; un tracé réussi se garde et se copie en texte", async () => {
    const { pageEssaiTrace, CARACTERES_ESSAI, CURSIVES_ESSAI } = await import("../src/screens/essai_trace");
    expect(CARACTERES_ESSAI).toEqual(["L", "E", "A", "M", "O", "S", "1", "2", "5", "8"]);
    expect(CURSIVES_ESSAI).toEqual(["e", "l", "t", "a", "n", "f"]);
    const page = pageEssaiTrace();
    document.body.replaceChildren(page);
    expect(page.querySelectorAll("[data-car]")).toHaveLength(16);
    expect(page.querySelectorAll(".et-cursive svg path").length).toBeGreaterThanOrEqual(6);
    expect(page.querySelectorAll("[data-tol]")).toHaveLength(3);
    const planche = page.querySelector(".planche") as HTMLElement;
    planche.getBoundingClientRect = () => ({ left: 0, top: 0, width: 116, height: 116, right: 116, bottom: 116, x: 0, y: 0, toJSON() {} }) as DOMRect;
    trait(planche, traitDuModele("L", 0));
    trait(planche, traitDuModele("L", 1));
    expect(page.querySelector(".et-resultat")!.textContent).toContain("Réussi");
    expect(page.querySelector('[data-car="L"] .et-marques')!.textContent).toContain("✓");
    (page.querySelector(".et-copier") as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 30));
    const texte = (page.querySelector(".et-texte") as HTMLTextAreaElement).value;
    const json = JSON.parse(texte);
    expect(json.v).toBe(2);
    expect(json.reglages).toMatchObject({ need: 0.75, rayons: { COUVRE: 0.8, SUR: 1.35 } });
    expect(json.essais).toHaveLength(1);
    expect(json.essais[0]).toMatchObject({ g: "L", ok: true, tol: 9, ordre: [0, 1] });
    expect(json.essais[0].traits).toHaveLength(2);
    const p0 = json.essais[0].traits[0].p as number[];
    expect(p0.length % 3).toBe(0); // x, y, temps, à la suite
    expect(p0.length / 3).toBeGreaterThan(20);
    expect(p0.every((v) => Number.isInteger(v))).toBe(true);
    expect(json.essais[0].traits[0].i.type).toBe("touch");
  });
  const nouvellePage = async () => {
    const { pageEssaiTrace } = await import("../src/screens/essai_trace");
    const page = pageEssaiTrace();
    document.body.replaceChildren(page);
    const planche = page.querySelector(".planche") as HTMLElement;
    planche.getBoundingClientRect = () => ({ left: 0, top: 0, width: 116, height: 116, right: 116, bottom: 116, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const copier = async () => {
      (page.querySelector(".et-copier") as HTMLButtonElement).click();
      await new Promise((r) => setTimeout(r, 30));
      return JSON.parse((page.querySelector(".et-texte") as HTMLTextAreaElement).value);
    };
    return { page, planche, copier };
  };
  withDom("« Copier » sur une planche vide, puis le L réussi : le L est marqué et copié", async () => {
    const { page, planche, copier } = await nouvellePage();
    expect((await copier()).essais).toHaveLength(0);
    trait(planche, traitDuModele("L", 0));
    trait(planche, traitDuModele("L", 1));
    expect(page.querySelector('[data-car="L"] .et-marques')!.textContent).toContain("✓");
    const json = await copier();
    expect(json.essais.map((e: { g: string; ok: boolean }) => [e.g, e.ok])).toEqual([["L", true]]);
  });
  withDom("« Copier » au milieu d'un essai le copie « en cours » sans le fermer : l'enfant le finit, il est gardé réussi", async () => {
    const { planche, copier } = await nouvellePage();
    trait(planche, traitDuModele("L", 0));
    const avant = await copier();
    expect(avant.essais).toHaveLength(1);
    expect(avant.essais[0]).toMatchObject({ g: "L", ok: false, enCours: true });
    trait(planche, traitDuModele("L", 1));
    const apres = await copier();
    expect(apres.essais).toHaveLength(1);
    expect(apres.essais[0]).toMatchObject({ g: "L", ok: true });
    expect(apres.essais[0].enCours).toBeUndefined();
  });
  withDom("changer de tolérance garde l'essai en cours (avec sa tolérance)", async () => {
    const { page, planche, copier } = await nouvellePage();
    trait(planche, traitDuModele("L", 0));
    (page.querySelector('[data-tol="11"]') as HTMLButtonElement).click();
    const json = await copier();
    expect(json.essais).toHaveLength(1);
    expect(json.essais[0]).toMatchObject({ g: "L", tol: 9, ok: false });
  });
  withDom("tous les traits faits mais un gribouillis : la page dit pourquoi ce n'est pas réussi", async () => {
    const { page, planche } = await nouvellePage();
    trait(planche, traitDuModele("L", 0));
    const barre = traitDuModele("L", 1);
    trait(planche, [...barre, ...barre.slice().reverse(), ...barre, ...barre.slice().reverse(), ...barre]);
    const r = page.querySelector(".et-resultat")!.textContent!;
    expect(r).not.toContain("Réussi");
    expect(r).toContain("gribouillis");
  });
  withDom("une lettre cursive : réussie dans le sens du modèle ; à l'envers, la page dit que le sens compte", async () => {
    const { cursiveSurPlanche } = await import("../src/cursive");
    const { page, planche, copier } = await nouvellePage();
    (page.querySelector('[data-car="e"]') as HTMLButtonElement).click();
    const g = cursiveSurPlanche("e")!;
    const pts = echantillon(g.prims[0]).pts.map(ecran);
    trait(planche, pts.slice().reverse());
    expect(page.querySelector(".et-resultat")!.textContent).toContain("le sens compte");
    (page.querySelector(".et-btn:nth-child(2)") as HTMLButtonElement).click(); // Effacer
    trait(planche, pts);
    expect(page.querySelector(".et-resultat")!.textContent).toContain("Réussi");
    const json = await copier();
    const e = json.essais.filter((x: { g: string }) => x.g === "e");
    expect(e.map((x: { ok: boolean }) => x.ok)).toEqual([false, true]);
    expect(e[1]).toMatchObject({ cursive: true, tol: 9, tolEff: g.tol });
  });
  withDom("« Revenir à l'appli » prévient une fois quand des essais ne sont pas copiés", async () => {
    const { page, planche } = await nouvellePage();
    trait(planche, traitDuModele("L", 0));
    const lien = page.querySelector(".et-retour") as HTMLAnchorElement;
    const e1 = new MouseEvent("click", { bubbles: true, cancelable: true });
    lien.dispatchEvent(e1);
    expect(e1.defaultPrevented).toBe(true);
    expect(page.querySelector(".et-resultat")!.textContent).toContain("perdus");
    const e2 = new MouseEvent("click", { bubbles: true, cancelable: true });
    lien.dispatchEvent(e2);
    expect(e2.defaultPrevented).toBe(false);
  });
});
