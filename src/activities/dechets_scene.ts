// Le voyage des déchets, en scène vivante (retours de l'essai, lot E) : le centre de tri, à la fin de chaque partie.
// Le grand hangar (280 × 160, comme la coupe du volcan ; peint trois fois plus grand par scripts/illustration/centre_tri.py) :
// Octave au pupitre du gros bouton, le tas que le camion a vidé, le tapis qui monte puis le grand tapis roulant, l'aimant
// suspendu au-dessus, la caisse du métal sous le tapis, et au bout du tapis la caisse du papier et du carton, puis celle du
// plastique. L'enfant appuie sur le gros bouton : le tapis démarre, les déchets sortent du tas et avancent ; le tapis
// s'arrête quand les deux déchets en fer sont sous les deux pointes de l'aimant ; l'enfant touche l'aimant : il descend,
// les attrape (clac !), les porte au-dessus de la caisse du métal et les lâche. Le tapis repart : au bout, le papier et le
// carton tombent dans leur caisse, et un souffle d'air pousse le plastique dans la sienne. Plume aide à chaque étape.
// Les caisses portent le dessin de ce qu'elles reçoivent et ont les couleurs de celles du chapitre 3 (le métal gris, le
// papier et le carton bruns, le plastique bleu). Les déchets sont les images du grand tri ; l'aimant n'attrape que le
// fer (la boîte de conserve et le couvercle du bocal : pas la canette, qui est en aluminium).
import type { Rng } from "../core";
import { image } from "../design/dessins";
import { calque, etincelles, mouvementReduit, scene, sujet, type Geste } from "../design/marionnette";
import type { ScenePartie } from "../host";
import { sfx } from "../services";
import { h } from "../ui";
import { aide, chemin, cible, doigt, fermer, ouvrir, partie, pause, SL, tenir, type Etape } from "./scenes_communes";

// La géométrie de la peinture (scripts/illustration/centre_tri.py), en unités du repère.
export const CT = {
  sol: 132, tapisY: 84, tapis: [98, 232] as const,
  // le dessus du tapis qui monte (du tas au grand tapis), puis le grand tapis
  montee: [[61.4, 119.7], [96, 82], [100, 84]] as const,
  aimant: [150, 52] as const, poles: 7, poleBas: 52.8,
  // le haut de chaque bac (son ouverture), en x et y
  bacs: { metal: [168, 113], papier: [238, 113], plastique: [266, 113] } as const,
  bouton: [44, 104] as const,
};
const TAILLE = 16; // la taille des déchets sur le tapis (leur plus grand côté), en unités du repère
const VITESSE = 40; // la vitesse du tapis, en unités par seconde

export const TRI_TEXTES = {
  bouton: "Voici le centre de tri : le camion y a vidé les déchets. Appuie sur le gros bouton vert : le tapis roulant démarre !",
  boutonClue: "Le gros bouton vert est juste à côté d'Octave.",
  boutonHint3: "Là, le gros bouton vert ! Appuie dessus.",
  boutonHint4: "Je t'aide : j'appuie sur le bouton pour toi.",
  roule: "Le tapis roulant emporte les déchets…",
  aimant: "Stop ! Sous le gros aimant rouge, il y a deux déchets en fer. Touche l'aimant : il va les attraper !",
  aimantClue: "L'aimant rouge pend au-dessus du tapis, au milieu.",
  aimantHint3: "Là, l'aimant ! Touche-le.",
  aimantHint4: "Je t'aide : je touche l'aimant pour toi.",
  attrape: "Clac ! L'aimant attrape la boîte de conserve et le couvercle : ils sont en fer. Il les lâche dans la caisse du métal.",
  fin: "Le tapis repart. Au bout, le papier et le carton tombent dans leur caisse, et un souffle d'air pousse le plastique dans la sienne. Tout est trié, bravo !",
};
const T = TRI_TEXTES;
export const ASTUCE_TRI = "avec un aimant de frigo, cherchez ensemble ce qui est en fer dans la cuisine : une boîte de conserve, un couvercle de bocal… mais pas la plupart des canettes, qui sont en aluminium !";

// Les déchets du tapis, tirés à chaque partie : un en plastique, deux en fer (ceux que l'aimant attrape), un en papier,
// un en carton. Leur place sur le tapis quand il s'arrête : les deux en fer sous les deux pointes de l'aimant.
export const TRI_OBJETS = {
  plastique: ["bouteille", "yaourt", "lait", "shampoing", "ketchup"],
  fer: ["conserve", "couvercle"],
  papier: ["journal", "prospectus", "magazine", "catalogue"],
  carton: ["carton", "pizza", "boite_oeufs", "chaussures"],
};
export const TRI_PLACES = { plastique: 112, fer1: CT.aimant[0] - CT.poles, fer2: CT.aimant[0] + CT.poles, papier: 184, carton: 210 };

/** La hauteur d'un déchet du grand tri, posé à la taille TAILLE (son plus grand côté). */
function hauteur(id: string): number {
  const im = image(`tri/${id}`);
  if (!im) return TAILLE;
  const [, , bl, bh] = im.boite;
  return (bh * TAILLE) / Math.max(bl, bh);
}
/** La longueur du chemin d'un déchet, du tas jusqu'à sa place x sur le tapis. */
function longueur(x: number): number {
  const p = [...CT.montee, [x, CT.tapisY]] as [number, number][];
  return p.slice(1).reduce((s, [a, b], i) => s + Math.hypot(a - p[i][0], b - p[i][1]), 0);
}

export function centreDeTri(rng: Rng, dire: (t: string) => Promise<void>): ScenePartie {
  const [bx, by] = CT.bouton, [ax, ay] = CT.aimant;
  const objets = [
    { id: rng.pick(TRI_OBJETS.plastique), x: TRI_PLACES.plastique, bac: "plastique" as const },
    { id: TRI_OBJETS.fer[0], x: TRI_PLACES.fer1, bac: "metal" as const },
    { id: TRI_OBJETS.fer[1], x: TRI_PLACES.fer2, bac: "metal" as const },
    { id: rng.pick(TRI_OBJETS.papier), x: TRI_PLACES.papier, bac: "papier" as const },
    { id: rng.pick(TRI_OBJETS.carton), x: TRI_PLACES.carton, bac: "papier" as const },
  ].map((o, i) => ({ ...o, nom: `objet${i}`, h: hauteur(o.id) }));
  const [x0, y0] = CT.montee[0];
  const taquets = (pts: string, cls: string) => `<polyline class="ct-taquets ${cls}" points="${pts}" fill="none" stroke="#8A919D" stroke-width="1.1" stroke-dasharray="1.2 5.2" stroke-linecap="round"/>`;
  const pieces = [
    { nom: "fond", svg: calque("centre-tri/fond", SL.k) },
    // les taquets du tapis : ils défilent quand le tapis roule
    { nom: "taquets", svg: taquets(`${x0 + 2.4},${y0 + 2.1} ${CT.montee[1][0] + 1.2},${CT.montee[1][1] + 1.2}`, "")
        + taquets(`${CT.tapis[0]},${CT.tapisY + 0.9} ${CT.tapis[1]},${CT.tapisY + 0.9}`, "") },
    // sur chaque caisse, ce qu'elle reçoit (comme les caisses du chapitre 3) : le métal, le papier et le carton, le plastique
    { nom: "etiquettes", svg: ([["metal", "conserve"], ["papier", "carton"], ["plastique", "bouteille"]] as const)
        .map(([b, id]) => sujet(`tri/${id}`, CT.bacs[b][0], CT.bacs[b][1] + 10, 9)).join("") },
    { nom: "bouton", svg: calque("centre-tri/bouton", SL.k), pivot: [bx, by] as [number, number] },
    { nom: "bouton-allume", svg: calque("centre-tri/bouton-allume", SL.k), pivot: [bx, by] as [number, number], etat: { o: 0 } },
    ...(["montre", "regarde", "waouh"] as const).map((p, i) => ({ nom: `octave-${p}`, svg: calque(`centre-tri/octave-${p}`, SL.k), etat: { o: i ? 0 : 1 } })),
    // les déchets : chacun posé par le milieu de sa base (il tourne autour), d'abord caché dans le tas
    ...objets.map((o) => ({ nom: o.nom, svg: sujet(`tri/${o.id}`, 0, -o.h / 2, TAILLE), pivot: [0, -o.h / 2] as [number, number], etat: { x: x0, y: y0, o: 0, s: 0.7, r: -48 } })),
    // l'aimant, et son câble qui monte jusqu'au plafond (il le suit quand il descend ou se déplace)
    { nom: "aimant", svg: `<line x1="${ax}" y1="${ay - 120}" x2="${ax}" y2="${ay - 15}" stroke="#59606C" stroke-width="1.2"/>${calque("centre-tri/aimant", SL.k)}` },
    // le souffle d'air, au bout du tapis
    { nom: "souffle", svg: [0, 1, 2].map((i) => `<path d="M${CT.tapis[1] - 9} ${CT.tapisY - 3 - i * 3.2} q4 -1.6 8 0 t8 0" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>`).join(""), etat: { o: 0 } },
  ];
  const sc = scene([SL.w, SL.h], pieces, { cls: "ct-svg", label: "Le centre de tri : le gros bouton, le tapis roulant, l'aimant et les bacs ; Octave est au pupitre", interactif: true });
  const el = h("div", { class: "sl ct", "data-sans-hote": "" });
  el.appendChild(sc.el);
  const svg = sc.el;
  let finir!: () => void;
  const fin = new Promise<void>((r) => (finir = r));
  let etape: "bouton" | "roule" | "aimant" | "attrape" | "fin" = "bouton";
  const passer = (e: typeof etape) => { etape = e; el.dataset.etape = e; };
  passer("bouton");
  const roule = (oui: boolean) => el.classList.toggle("roule", oui);
  // Octave change de pose en un court fondu (sa pose suivante apparaît, l'autre s'efface)
  const octave = (p: "montre" | "regarde" | "waouh") => void sc.jouer((["montre", "regarde", "waouh"] as const).map((q): Geste => ({ p: `octave-${q}`, de: 0, a: 250, vers: { o: q === p ? 1 : 0 } })));

  // 1. le gros bouton : le tapis démarre, les déchets sortent du tas et avancent jusqu'à leur place
  const bouton = cible(svg, "ct-bouton", "Le gros bouton vert : appuie pour démarrer le tapis", bx, by - 0.6, 16);
  bouton.addEventListener("click", () => void demarre());
  async function demarre() {
    if (etape !== "bouton") return;
    passer("roule");
    fermer(bouton);
    el.querySelector(".sc-doigt")?.remove();
    sfx.tap(); sfx.rumble(0.6);
    octave("regarde");
    const parle = dire(T.roule);
    const L = Math.max(...objets.map((o) => longueur(o.x)));
    const arrivee = 300 + (L / VITESSE) * 1000;
    const gestes: Geste[] = [{ p: "bouton", de: 0, a: 120, vers: { s: 0.9 } }, { p: "bouton", de: 120, a: 300, vers: { s: 1 } },
      { p: "bouton-allume", de: 0, a: 150, vers: { o: 1 } }];
    for (const o of objets) {
      const debut = arrivee - (longueur(o.x) / VITESSE) * 1000;
      const c = chemin(o.nom, [...CT.montee, [o.x, CT.tapisY]], debut, VITESSE);
      gestes.push({ p: o.nom, de: debut, a: debut + 250, vers: { o: 1, s: 1 } }, ...c.gestes,
        // il se redresse en arrivant sur le grand tapis
        { p: o.nom, de: c.gestes[0].a - 200, a: c.gestes[1].a, vers: { r: 0 } });
    }
    roule(true);
    await sc.jouer(gestes);
    roule(false);
    await parle; // (avec « Réduire les animations », le tapis s'arrête tout de suite : on laisse finir la phrase)
    if (!svg.isConnected) return;
    passer("aimant");
    ouvrir(bouton, aimant);
    await dire(T.aimant);
  }

  // 2. l'aimant : il descend, attrape les deux déchets en fer, les porte au-dessus de la caisse du métal et les lâche
  const aimant = cible(svg, "ct-aimant", "L'aimant rouge : touche-le pour attraper le fer", ax, ay - 6, 17, 16, false);
  aimant.addEventListener("click", () => void attrape());
  async function attrape() {
    if (etape !== "aimant") return;
    passer("attrape");
    fermer(aimant);
    el.querySelector(".sc-doigt")?.remove();
    const parle = dire(T.attrape);
    const fer = objets.filter((o) => o.bac === "metal");
    const descente = 8, decale = CT.bacs.metal[0] - ax;
    // il descend ; les déchets en fer sautent sous ses pointes (clac !)
    await sc.jouer([{ p: "aimant", de: 0, a: 450, vers: { y: descente }, courbe: "entree" },
      ...fer.map((o, i): Geste => ({ p: o.nom, de: 430 + i * 60, a: 650 + i * 60, vers: { y: CT.poleBas + descente + o.h }, courbe: "sortie" }))]);
    if (!svg.isConnected) return;
    sfx.hop();
    await tenir();
    if (!svg.isConnected) return;
    // il remonte et glisse au-dessus de la caisse du métal
    await sc.jouer([{ p: "aimant", de: 100, a: 1000, vers: { x: decale, y: 0 }, courbe: "doux" },
      ...fer.map((o): Geste => ({ p: o.nom, de: 100, a: 1000, vers: { x: o.x + decale, y: CT.poleBas + o.h }, courbe: "doux" }))]);
    await tenir();
    if (!svg.isConnected) return;
    // il les lâche : ils tombent dans le bac (et disparaissent dedans)
    const [mx, my] = CT.bacs.metal;
    await sc.jouer([...fer.flatMap((o, i): Geste[] => [
      { p: o.nom, de: i * 120, a: 520 + i * 120, vers: { x: mx + (i ? 4 : -4), y: my + 3, r: i ? 30 : -25 }, courbe: "chute" },
      { p: o.nom, de: 380 + i * 120, a: 560 + i * 120, vers: { o: 0 } }]),
      ...etincelles(sc, mx, my - 6, 600, 12, 6),
      { p: "aimant", de: 700, a: 1500, vers: { x: 0, y: 0 }, courbe: "doux" }]);
    if (!svg.isConnected) return;
    sfx.drum();
    await parle;
    if (!svg.isConnected) return;
    await range();
  }

  // 3. le tapis repart : le papier et le carton tombent dans leur bac ; le souffle pousse le plastique dans le sien
  async function range() {
    passer("fin");
    const parle = dire(T.fin);
    roule(true);
    const bout = CT.tapis[1], [px, py] = CT.bacs.papier, [qx, qy] = CT.bacs.plastique;
    const gestes: Geste[] = [];
    let dernier = 0;
    for (const o of objets.filter((x) => x.bac !== "metal")) {
      const arrive = ((bout - o.x) / VITESSE) * 1000;
      gestes.push({ p: o.nom, de: 0, a: arrive, vers: { x: bout }, courbe: "lin" });
      if (o.bac === "papier") {
        gestes.push({ p: o.nom, de: arrive, a: arrive + 520, vers: { x: px + (o.x > 200 ? -3 : 3), y: py + 3, r: o.x > 200 ? 40 : -35 }, courbe: "chute" },
          { p: o.nom, de: arrive + 380, a: arrive + 560, vers: { o: 0 } });
        dernier = Math.max(dernier, arrive + 560);
      } else {
        // le souffle d'air : un petit vol par-dessus la caisse du papier, jusque dans celle du plastique
        gestes.push({ p: "souffle", de: arrive - 150, a: arrive + 50, vers: { o: 1 } }, { p: "souffle", de: arrive + 450, a: arrive + 700, vers: { o: 0 } },
          { p: o.nom, de: arrive, a: arrive + 420, vers: { x: (bout + qx) / 2 + 4, y: CT.tapisY - 22, r: 90 }, courbe: "sortie" },
          { p: o.nom, de: arrive + 420, a: arrive + 900, vers: { x: qx, y: qy + 3, r: 200 }, courbe: "chute" },
          { p: o.nom, de: arrive + 760, a: arrive + 940, vers: { o: 0 } });
        dernier = Math.max(dernier, arrive + 940);
        window.setTimeout(() => { if (svg.isConnected) sfx.whoosh(); }, mouvementReduit() ? 0 : arrive);
      }
    }
    if (mouvementReduit()) {
      // « Réduire les animations » : on voit les déchets au bout du tapis, puis dans leur caisse, avant qu'ils y disparaissent
      const reste = objets.filter((x) => x.bac !== "metal");
      reste.slice().reverse().forEach((o, i) => sc.poser(o.nom, { x: bout - 6 - i * 13, y: CT.tapisY, r: 0 }));
      await tenir();
      if (!svg.isConnected) return;
      for (const o of reste) sc.poser(o.nom, o.bac === "papier" ? { x: px + (o.x > 200 ? -4 : 4), y: py + 2, r: o.x > 200 ? 30 : -25 } : { x: qx, y: qy + 2, r: 0 });
      sc.poser("souffle", { o: 1 });
      await tenir();
      if (!svg.isConnected) return;
      sc.poser("souffle", { o: 0 });
      for (const o of reste) sc.poser(o.nom, { o: 0 });
    } else {
      await sc.jouer([...gestes, ...etincelles(sc, px, py - 8, dernier - 300, 12, 5), ...etincelles(sc, qx, qy - 8, dernier, 12, 5)]);
    }
    roule(false);
    if (!svg.isConnected) return;
    octave("waouh"); sfx.success();
    await parle;
    await pause(400);
    if (!svg.isConnected) return;
    finir();
  }

  const etapes: Record<string, Etape> = {
    bouton: { texte: T.bouton, indice: (k) => {
      if (k <= 1) return T.bouton;
      if (k === 2) { bouton.classList.add("hinted"); return T.boutonClue; }
      if (k === 3) { doigt(el, bx, by + 4, "sc-tape"); return T.boutonHint3; }
      return aide(dire, svg, T.boutonHint4, demarre);
    } },
    aimant: { texte: T.aimant, indice: (k) => {
      if (k <= 1) return T.aimant;
      if (k === 2) { aimant.classList.add("hinted"); return T.aimantClue; }
      if (k === 3) { doigt(el, ax, ay + 2, "sc-tape"); return T.aimantHint3; }
      return aide(dire, svg, T.aimantHint4, attrape);
    } },
    // pendant que la machine travaille, Plume se tait (sa phrase couperait l'explication) ; l'oreille la redit
    roule: { texte: T.roule, indice: () => "" },
    attrape: { texte: T.attrape, indice: () => "" },
    fin: { texte: T.fin, indice: () => "" },
  };
  return partie("dechets-tri", el, ASTUCE_TRI, fin, () => etapes[etape]);
}

/** Toutes les phrases de la scène du centre de tri (pour la voix). */
export const lignesSceneTri = (): string[] => Object.values(TRI_TEXTES);

export const DECHETS_SCENE_CSS = `
.dcamion-scene{display:contents}
.dcamion-cible{position:absolute;cursor:pointer;border-radius:18px;-webkit-tap-highlight-color:transparent}
.dcamion-cible:focus,.dbin:focus{outline:none}
.dcamion-cible:focus-visible,.dbin:focus-visible{outline:3px solid #12737B;outline-offset:3px}
.ct.roule .ct-taquets{animation:ct-taquets .16s linear infinite}
@keyframes ct-taquets{from{stroke-dashoffset:0}to{stroke-dashoffset:-6.4}}
`;
