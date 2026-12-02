// Le voyage de la goutte, en scènes vivantes (retours de l'essai, lot E) : l'enfant fait voyager Ploc lui-même.
// Deux scènes du même repère que la coupe du volcan (280 × 160 ; peintes trois fois plus grandes par
// scripts/illustration/goutte_vivante.py) :
// - la nature, au début de chaque partie : l'enfant fait monter le soleil, la mer chauffe, Ploc s'envole en vapeur et
//   entre dans le nuage ; il touche le nuage, il pleut, Ploc tombe sur la montagne, descend la rivière, revient à la mer ;
// - la ville, à la fin : il met la pompe en marche (Ploc passe à l'usine, monte au château d'eau), puis il ouvre le
//   robinet (Ploc coule dans l'évier, part aux égouts, la station d'épuration le nettoie, il revient dans la rivière).
// Chaque scène a ses étapes ; Plume aide à chacune (indices 1 à 4 ; au 4e, l'étape se joue d'elle-même).
import { calque, etincelles, mouvementReduit, scene, sujet } from "../design/marionnette";
import type { ScenePartie } from "../host";
import { h } from "../ui";
import { aide, chemin, cible, doigt, fermer, ouvrir, partie, pause, SL, tenir, type Etape } from "./scenes_communes";

export const GV = SL;
// La géométrie de la peinture (scripts/illustration/goutte_vivante.py), en unités du repère.
export const GV_MER = { x0: 204, y: 112 };
export const GV_RIVIERE: [number, number][] = [[60, 66], [64, 78], [70, 90], [78, 100], [90, 105.6], [120, 106], [150, 106.2], [180, 106.4], [200, 106.8], [214, 112.6]];
export const GV_NUAGE = { x: 82, y: 24 };
export const GV_SOLEIL = { x: 262, bas: 98, haut: 24, r: 12 };
/** Ploc dans la mer, au début et à la fin de la scène de la nature. */
export const GV_PLOC_MER: [number, number] = [226, 109];
export const GV_VILLE = {
  sol: 112, riviere: 138, pompe: [34, 112], usine: [78, 112], chateau: [146, 16, 30, 26], robinet: [206, 84], evier: [206, 96],
  // la station d'épuration : le bassin de l'eau sale puis celui de l'eau propre (x), leur fond, la surface de l'eau, le
  // tuyau entre les deux ; les égouts, sous la rue
  bassins: [[233, 254], [259, 277]], bassinBas: 133, eauBassin: 117, passage: 124, egout: 128,
} as const;

export const GOUTTE_TEXTES = {
  soleil: "Ploc nage dans la mer. Fais monter le soleil : glisse-le vers le haut du ciel !",
  soleilClue: "Mets ton doigt sur le soleil, et monte tout en haut du ciel.",
  soleilHint3: "Suis la flèche, avec le soleil.",
  soleilHint4: "Je t'aide : le soleil monte…",
  evapore: "Le soleil chauffe la mer : Ploc devient de la vapeur, et s'envole dans le ciel !",
  nuage: "Ploc est dans le nuage. Le nuage est tout lourd de gouttes : touche-le pour faire pleuvoir !",
  nuageClue: "Touche le gros nuage, là-haut.",
  nuageHint3: "Là, le nuage ! Touche-le.",
  nuageHint4: "Je t'aide : je touche le nuage pour toi.",
  pluie: "Il pleut ! Ploc tombe sur la montagne, il descend le ruisseau, puis la rivière… et revient à la mer. C'est le grand tour de l'eau !",
  pompe: "Ploc est dans la rivière. Mets la pompe en marche : touche le bouton vert !",
  pompeClue: "Le bouton vert est sur la petite maison de la pompe, au bord de la rivière.",
  pompeHint3: "Là, le bouton vert ! Touche-le.",
  pompeHint4: "Je t'aide : la pompe se met en marche !",
  usine: "La pompe aspire Ploc. À l'usine, on rend l'eau bonne à boire ; puis Ploc monte dans le château d'eau.",
  robinet: "Maintenant, ouvre le robinet de la maison !",
  robinetClue: "Le robinet est dans la maison, au-dessus de l'évier.",
  robinetHint3: "Là, le robinet ! Touche-le.",
  robinetHint4: "Je t'aide : le robinet s'ouvre !",
  egouts: "On fait la vaisselle avec Ploc : il devient tout sale ! Il part dans les égouts, jusqu'à la station d'épuration, qui nettoie l'eau. Le voilà tout propre, de retour dans la rivière !",
};
const T = GOUTTE_TEXTES;
export const ASTUCE_NATURE = "faites bouillir un peu d'eau dans une casserole avec un couvercle (l'enfant regarde de loin) : la vapeur monte, puis retombe en gouttes, comme la pluie.";
export const ASTUCE_VILLE = "ouvrez le robinet ensemble et cherchez le compteur d'eau de la maison : l'eau arrive par un tuyau, sous la rue.";

const lisse = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const r1 = (n: number) => Math.round(n * 10) / 10;

// Ploc : un groupe posé à l'origine (son milieu en 0, 0), que l'on déplace en x, y ; ses trois visages ; il flotte
// doucement quand il est dans l'eau (une animation CSS, coupée avec « Réduire les animations »).
const PLOC_TAILLE = 15;
// Les taches de l'eau sale (après l'évier, jusqu'à la station d'épuration) : posées sur le corps, loin du visage.
const TACHES: [number, number, number, number][] = [[-1.2, -4.2, 1.1, 0.8], [1.6, -2.6, 0.8, 0.6], [-3.3, 2.6, 0.8, 0.9], [3.1, 3.2, 0.9, 0.7], [0.4, 4.3, 1.0, 0.5]];
const plocPiece = (x: number, y: number) => ({
  nom: "ploc", etat: { x, y }, pivot: [0, 0] as [number, number],
  svg: `<g class="gv-flotte">${(["content", "waouh", "cligne"] as const).map((e, i) =>
    `<g class="gv-ploc-${e}"${i ? ' display="none"' : ""}>${sujet(`goutte-vivante/ploc-${e}`, 0, -2, PLOC_TAILLE)}</g>`).join("")}`
    + `<g class="gv-ploc-sale" display="none">${TACHES.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#7A6A45" opacity=".85"/>`).join("")}</g></g>`,
});
function visage(svg: SVGSVGElement, e: "content" | "waouh" | "cligne") {
  for (const v of ["content", "waouh", "cligne"]) svg.querySelector(`.gv-ploc-${v}`)?.setAttribute("display", v === e ? "inline" : "none");
}
const flotte = (svg: SVGSVGElement, oui: boolean) => svg.querySelector('[data-p="ploc"]')?.classList.toggle("gv-dans-l-eau", oui);
const sale = (svg: SVGSVGElement, oui: boolean) => svg.querySelector(".gv-ploc-sale")?.setAttribute("display", oui ? "inline" : "none");

// ---------------------------------------------------------------------------- la nature
export function sceneNature(dire: (t: string) => Promise<void>): ScenePartie {
  const S = GV_SOLEIL;
  const pieces = [
    { nom: "fond", svg: calque("goutte-vivante/nature-fond", GV.k) },
    { nom: "mer-chaude", svg: calque("goutte-vivante/mer-chaude", GV.k), etat: { o: 0 } },
    { nom: "vapeur", svg: [226, 242, 258].map((x, i) => `<g class="vv-bouffee" style="animation-delay:${(-i * 1.3).toFixed(1)}s">${sujet("volcan-vivant/vapeur", x, 104, 14)}</g>`).join(""), etat: { o: 0 } },
    { nom: "nuage", svg: calque("goutte-vivante/nuage", GV.k), pivot: [GV_NUAGE.x, GV_NUAGE.y + 6] as [number, number], etat: { o: 0, s: 0.4 } },
    { nom: "nuage-pluie", svg: calque("goutte-vivante/nuage-pluie", GV.k), pivot: [GV_NUAGE.x, GV_NUAGE.y + 6] as [number, number], etat: { o: 0 } },
    { nom: "pluie", svg: Array.from({ length: 16 }, (_, i) => {
        const x = 52 + (i % 8) * 8 + (i >= 8 ? 4 : 0), y = 40 + ((i * 37) % 44);
        return `<line class="gv-goutte" x1="${x}" y1="${y}" x2="${x - 1.4}" y2="${y + 6}" stroke="#6FB1DE" stroke-width="1.4" stroke-linecap="round" style="animation-delay:${(-(i * 0.13) % 0.7).toFixed(2)}s"/>`;
      }).join(""), etat: { o: 0 } },
    plocPiece(...GV_PLOC_MER),
    { nom: "soleil", svg: `<g class="gv-soleil-dessin">${sujet("carte/soleil", S.x, S.bas, S.r * 2.4)}</g>`, pivot: [S.x, S.bas] as [number, number] },
  ];
  const sc = scene([GV.w, GV.h], pieces, { cls: "gv-svg", label: "La mer, la montagne et la rivière ; Ploc nage dans la mer", interactif: true });
  const el = h("div", { class: "sl gv" });
  el.appendChild(sc.el);
  const svg = sc.el;
  flotte(svg, true);
  let finir!: () => void;
  const fin = new Promise<void>((r) => (finir = r));
  let etape: "soleil" | "monte" | "nuage" | "pluie" = "soleil";

  // 1. le soleil : on le glisse vers le haut (ou on le touche : il monte d'un bond)
  const soleil = cible(svg, "gv-soleil", "Le soleil : glisse-le vers le haut du ciel", S.x, S.bas, 16);
  let p = 0, track = false, moved = false, y0 = 0, p0 = 0, doigtLeve = -1e9;
  const posSoleil = () => { const y = S.bas - (S.bas - S.haut) * p; sc.poser("soleil", { y: y - S.bas }); soleil.setAttribute("transform", `translate(0 ${r1(y - S.bas)})`); };
  const setP = (v: number) => {
    if (etape !== "soleil") return;
    p = Math.max(p, Math.min(1, v));
    posSoleil();
    sc.poser("mer-chaude", { o: lisse(0.1, 0.6, p) });
    sc.poser("vapeur", { o: lisse(0.3, 0.75, p) });
    if (p >= 0.98) void evapore();
  };
  const avance = (vers: number, ms: number) => {
    if (mouvementReduit() || typeof requestAnimationFrame !== "function") { setP(vers); return; }
    const from = p, t0 = performance.now();
    const pas = (t: number) => { const u = Math.min(1, (t - t0) / ms); setP(from + (vers - from) * (1 - (1 - u) ** 2)); if (u < 1 && svg.isConnected && etape === "soleil") requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  };
  const pt = (e: PointerEvent) => { const r = svg.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * GV.w, y: ((e.clientY - r.top) / r.height) * GV.h }; };
  soleil.addEventListener("pointerdown", (e) => {
    if (etape !== "soleil") return;
    track = true; moved = false; y0 = pt(e).y; p0 = p;
    el.querySelector(".sc-doigt")?.remove();
    try { soleil.setPointerCapture(e.pointerId); } catch { /* */ }
  });
  soleil.addEventListener("pointermove", (e) => {
    if (!track) return;
    const dy = y0 - pt(e).y;
    if (Math.abs(dy) > 2) moved = true;
    setP(p0 + dy / (S.bas - S.haut));
  });
  const lacher = () => { if (!track) return; track = false; doigtLeve = performance.now(); if (!moved) avance(Math.min(1, p + 0.25), 600); };
  soleil.addEventListener("pointerup", lacher);
  soleil.addEventListener("pointercancel", () => { track = false; });
  soleil.addEventListener("click", () => { if (etape === "soleil" && performance.now() - doigtLeve > 500) avance(Math.min(1, p + 0.25), 600); });

  // 2. Ploc s'envole avec la vapeur, et entre dans le nuage
  async function evapore() {
    if (etape !== "soleil") return;
    etape = "monte";
    fermer(soleil);
    el.querySelector(".sc-doigt")?.remove(); svg.querySelector(".gv-fleche")?.remove();
    flotte(svg, false); visage(svg, "waouh");
    const monte = chemin("ploc", [GV_PLOC_MER, [222, 86], [196, 58], [150, 40]], 300, 70);
    const entre = chemin("ploc", [[150, 40], [GV_NUAGE.x + 10, GV_NUAGE.y + 8]], 0, 70);
    const parle = dire(T.evapore);
    await sc.jouer(monte.gestes);
    await tenir();
    if (!svg.isConnected) return;
    await sc.jouer([...entre.gestes,
      { p: "ploc", de: entre.fin - 250, a: entre.fin + 150, vers: { o: 0, s: 0.6 } },
      { p: "nuage", de: entre.fin - 500, a: entre.fin + 200, vers: { o: 1, s: 1 }, courbe: "sortie" }]);
    await parle;
    if (!svg.isConnected) return;
    etape = "nuage";
    ouvrir(soleil, nuage);
    void dire(T.nuage);
  }
  // 3. on touche le nuage : il pleut ; Ploc tombe sur la montagne, descend la rivière, revient à la mer
  const nuage = cible(svg, "gv-nuage", "Le nuage : touche-le pour faire pleuvoir", GV_NUAGE.x - 1, GV_NUAGE.y - 3.5, 35, 16, false);
  nuage.addEventListener("click", () => void pleut());
  async function pleut() {
    if (etape !== "nuage") return;
    etape = "pluie";
    fermer(nuage);
    el.querySelector(".sc-doigt")?.remove();
    visage(svg, "cligne");
    const [sx, sy] = GV_RIVIERE[0];
    const descente = chemin("ploc", GV_RIVIERE, 0, 52);
    const parle = dire(T.pluie);
    await sc.jouer([
      { p: "nuage-pluie", de: 0, a: 300, vers: { o: 1 } }, { p: "pluie", de: 150, a: 450, vers: { o: 1 } },
      // Ploc tombe avec la pluie
      { p: "ploc", de: 400, a: 401, vers: { x: sx + 4, y: GV_NUAGE.y + 14, s: 1 } }, { p: "ploc", de: 420, a: 600, vers: { o: 1 } },
      { p: "ploc", de: 500, a: 1300, vers: { x: sx, y: sy }, courbe: "entree" }]);
    await tenir();
    if (!svg.isConnected) return;
    // « Réduire les animations » : on voit aussi Ploc dans la rivière, avant la mer
    if (mouvementReduit()) { sc.poser("ploc", { x: 150, y: 106.2 }); await tenir(); if (!svg.isConnected) return; }
    await sc.jouer([
      ...descente.gestes,
      // la pluie s'arrête : le nuage, plus léger, redevient blanc et rapetisse
      { p: "pluie", de: descente.fin - 1200, a: descente.fin - 900, vers: { o: 0 } }, { p: "nuage-pluie", de: descente.fin - 1100, a: descente.fin - 700, vers: { o: 0 } },
      { p: "nuage", de: descente.fin - 1100, a: descente.fin - 400, vers: { s: 0.8 }, courbe: "doux" },
      { p: "ploc", de: descente.fin, a: descente.fin + 700, vers: { x: GV_PLOC_MER[0], y: GV_PLOC_MER[1] }, courbe: "doux" },
    ]);
    if (!svg.isConnected) return;
    flotte(svg, true); visage(svg, "waouh");
    void sc.jouer(etincelles(sc, GV_PLOC_MER[0], GV_PLOC_MER[1] - 5, 0, 10, 5));
    await parle;
    finir();
  }

  const etapes: Record<string, Etape> = {
    soleil: { texte: T.soleil, indice: (k) => {
      if (k <= 1) return T.soleil;
      if (k === 2) { soleil.classList.add("hinted"); return T.soleilClue; }
      if (k === 3) {
        if (!svg.querySelector(".gv-fleche")) svg.insertAdjacentHTML("beforeend", `<g class="gv-fleche" pointer-events="none"><path d="M${S.x} ${S.bas - 14} V${S.haut + 4}" stroke="#fff" stroke-width="2.6" stroke-dasharray="5 5" stroke-linecap="round" fill="none"/>`
          + `<path d="M${S.x - 7} ${S.haut + 12} L${S.x} ${S.haut + 3} L${S.x + 7} ${S.haut + 12}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`);
        doigt(el, S.x, S.bas + 6, "sc-monte");
        return T.soleilHint3;
      }
      return aide(dire, svg, T.soleilHint4, () => { if (etape === "soleil") avance(1, 2000); });
    } },
    nuage: { texte: T.nuage, indice: (k) => {
      if (k <= 1) return T.nuage;
      if (k === 2) { nuage.classList.add("hinted"); return T.nuageClue; }
      if (k === 3) { doigt(el, GV_NUAGE.x - 1, GV_NUAGE.y + 9, "sc-tape"); return T.nuageHint3; }
      return aide(dire, svg, T.nuageHint4, pleut);
    } },
    // pendant que Ploc voyage, Plume se tait (sa phrase couperait l'explication) ; l'oreille redit ce qui se passe
    monte: { texte: T.evapore, indice: () => "" },
    pluie: { texte: T.pluie, indice: () => "" },
  };
  return partie("goutte-nature", el, ASTUCE_NATURE, fin, () => etapes[etape]);
}

// ---------------------------------------------------------------------------- la ville
export function sceneVille(dire: (t: string) => Promise<void>): ScenePartie {
  const V = GV_VILLE;
  const [tx, ty, tl, th] = V.chateau;
  const cuve = { x: tx - tl / 2 + 3, y: ty + 4, w: tl - 6, h: th - 7 };
  const pieces = [
    { nom: "fond", svg: calque("goutte-vivante/ville-fond", GV.k) },
    { nom: "eau-chateau", svg: `<rect class="gv-cuve" x="${cuve.x}" y="${cuve.y + cuve.h}" width="${cuve.w}" height="0" rx="2" fill="#7CC4E6"/>` },
    { nom: "robinet", svg: calque("goutte-vivante/robinet-ouvert", GV.k), etat: { o: 0 } },
    // les bulles du bassin de l'eau sale, quand on la brasse
    { nom: "bulles", svg: [[237, 130, 1.8], [241, 127, 1.4], [246.5, 131, 1.7], [250, 128, 1.3], [239.5, 124, 1.2], [244.5, 129, 1.5]].map(([x, y, r], i) =>
        `<circle class="vv-bulle" style="animation-delay:${(-i * 0.6).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="#F4F7FA"/>`).join(""), etat: { o: 0 } },
    plocPiece(22, 146),
  ];
  const sc = scene([GV.w, GV.h], pieces, { cls: "gv-svg", label: "La ville : la rivière, la pompe, l'usine, le château d'eau, la maison et la station d'épuration", interactif: true });
  const el = h("div", { class: "sl gv" });
  el.appendChild(sc.el);
  const svg = sc.el;
  flotte(svg, true);
  let finir!: () => void;
  const fin = new Promise<void>((r) => (finir = r));
  let etape: "pompe" | "monte" | "robinet" | "egouts" = "pompe";
  const [px, py] = V.pompe, [ux, uy] = V.usine, [rx, ry] = V.robinet, [ex, ey] = V.evier;
  const [[s0], [p0, p1]] = V.bassins, sale1: [number, number] = [s0 + 5.5, V.eauBassin + 3.5], propre: [number, number] = [(p0 + p1) / 2, V.eauBassin + 3.5];

  // le bouton vert de la pompe (dessiné ici : il s'allume quand on le touche)
  svg.insertAdjacentHTML("beforeend", `<g class="gv-bouton" pointer-events="none"><circle cx="${px + 6}" cy="${py - 9}" r="3.4" fill="#2E8C57" stroke="#273043" stroke-width=".8"/>`
    + `<circle class="gv-bouton-lumiere" cx="${px + 6}" cy="${py - 9}" r="3.4" fill="#5BE08F" opacity="0"/></g>`);
  const pompe = cible(svg, "gv-pompe", "Le bouton vert de la pompe", px + 6, py - 9, 16);
  const robinet = cible(svg, "gv-robinet", "Le robinet de la maison", rx - 1, ry - 3, 16, 16, false);
  const remplir = (f: number, ms: number) => new Promise<void>((res) => {
    const r = svg.querySelector(".gv-cuve")!;
    const pose = (v: number) => { r.setAttribute("y", String(r1(cuve.y + cuve.h * (1 - v)))); r.setAttribute("height", String(r1(cuve.h * v))); };
    const from = Number(r.getAttribute("height")) / cuve.h;
    if (mouvementReduit() || typeof requestAnimationFrame !== "function") { pose(f); res(); return; }
    const t0 = performance.now();
    const pas = (t: number) => { const u = Math.min(1, (t - t0) / ms); pose(from + (f - from) * u); if (u < 1 && svg.isConnected) requestAnimationFrame(pas); else res(); };
    requestAnimationFrame(pas);
  });

  pompe.addEventListener("click", () => void marche());
  async function marche() {
    if (etape !== "pompe") return;
    etape = "monte";
    fermer(pompe);
    el.querySelector(".sc-doigt")?.remove();
    svg.querySelector(".gv-bouton-lumiere")?.setAttribute("opacity", "1");
    flotte(svg, false); visage(svg, "waouh");
    const parle = dire(T.usine);
    // la rivière → la pompe → l'usine (elle brille : l'eau est rendue bonne à boire) → la cuve → le château d'eau
    const a = chemin("ploc", [[22, 146], [28, 146], [28, py], [px, py - 8], [px + 12, py - 6], [ux - 18, uy - 6], [ux, uy - 12]], 200, 55);
    const b = chemin("ploc", [[ux, uy - 12], [ux + 28, uy - 7], [ux + 28, V.sol + 9], [tx, V.sol + 9], [tx, ty + th], [tx, ty + th - 8]], 0, 70);
    await sc.jouer([...a.gestes, ...etincelles(sc, ux, uy - 16, a.fin, 12, 6)]);
    await (mouvementReduit() ? tenir() : pause(300));
    if (!svg.isConnected) return;
    await sc.jouer(b.gestes);
    if (!svg.isConnected) return;
    visage(svg, "content");
    await remplir(0.8, 700);
    await parle;
    if (!svg.isConnected) return;
    etape = "robinet";
    ouvrir(pompe, robinet);
    void dire(T.robinet);
  }
  robinet.addEventListener("click", () => void ouvre());
  async function ouvre() {
    if (etape !== "robinet") return;
    etape = "egouts";
    fermer(robinet);
    el.querySelector(".sc-doigt")?.remove();
    visage(svg, "waouh");
    const parle = dire(T.egouts);
    const vide = remplir(0.35, 1200);
    // le château d'eau → la maison → le robinet, qui s'ouvre → l'évier
    const a = chemin("ploc", [[tx, ty + th - 8], [tx, V.sol + 9], [ex - 14, V.sol + 9], [ex - 14, ry - 4], [rx - 1, ry - 4], [rx + 1, ry + 2]], 0, 80);
    await sc.jouer([{ p: "robinet", de: 0, a: 200, vers: { o: 1 } }, ...a.gestes, { p: "ploc", de: a.fin, a: a.fin + 300, vers: { x: ex, y: ey - 3 }, courbe: "entree" }]);
    await tenir();
    if (!svg.isConnected) return;
    // l'évier → les égouts : Ploc se salit ; il arrive dans le bassin de l'eau sale, qu'on brasse (des bulles)
    sale(svg, true); visage(svg, "cligne");
    const b = chemin("ploc", [[ex, ey - 3], [ex, ey + 4], [ex, V.egout], [s0 + 3, V.egout], sale1], 300, 60);
    await sc.jouer([{ p: "robinet", de: 0, a: 300, vers: { o: 0 } }, ...b.gestes, { p: "bulles", de: b.fin - 300, a: b.fin + 100, vers: { o: 1 } }]);
    if (!svg.isConnected) return;
    flotte(svg, true);
    await (mouvementReduit() ? tenir() : pause(1500));
    if (!svg.isConnected) return;
    // par le tuyau, dans le bassin de l'eau propre : Ploc est tout propre
    flotte(svg, false);
    const c = chemin("ploc", [sale1, [s0 + 19, V.passage], [p0 + 2, V.passage], propre], 0, 50);
    await sc.jouer([...c.gestes, { p: "bulles", de: 0, a: 400, vers: { o: 0 } }]);
    if (!svg.isConnected) return;
    sale(svg, false); visage(svg, "waouh");
    await sc.jouer(etincelles(sc, propre[0], propre[1] - 5, 0, 10, 6));
    await tenir();
    if (!svg.isConnected) return;
    // la sortie : Ploc retourne dans la rivière
    const d = chemin("ploc", [propre, [propre[0], V.bassinBas], [propre[0], V.riviere + 5], [propre[0] - 12, V.riviere + 9]], 0, 55);
    await sc.jouer(d.gestes);
    await vide;
    if (!svg.isConnected) return;
    flotte(svg, true);
    await parle;
    finir();
  }

  const etapes: Record<string, Etape> = {
    pompe: { texte: T.pompe, indice: (k) => {
      if (k <= 1) return T.pompe;
      if (k === 2) { pompe.classList.add("hinted"); return T.pompeClue; }
      if (k === 3) { doigt(el, px + 6, py - 2, "sc-tape"); return T.pompeHint3; }
      return aide(dire, svg, T.pompeHint4, marche);
    } },
    robinet: { texte: T.robinet, indice: (k) => {
      if (k <= 1) return T.robinet;
      if (k === 2) { robinet.classList.add("hinted"); return T.robinetClue; }
      if (k === 3) { doigt(el, rx - 1, ry + 4, "sc-tape"); return T.robinetHint3; }
      return aide(dire, svg, T.robinetHint4, ouvre);
    } },
    monte: { texte: T.usine, indice: () => "" },
    egouts: { texte: T.egouts, indice: () => "" },
  };
  return partie("goutte-ville", el, ASTUCE_VILLE, fin, () => etapes[etape]);
}

/** Toutes les phrases des scènes de la goutte (pour la voix). */
export const lignesScenesGoutte = (): string[] => Object.values(GOUTTE_TEXTES);

export const GOUTTE_SCENE_CSS = `
.gv .gv-goutte{animation:gv-goutte .7s linear infinite}
@keyframes gv-goutte{from{transform:translateY(-6px);opacity:.2}30%{opacity:1}to{transform:translateY(18px);opacity:.2}}
.gv .gv-dans-l-eau .gv-flotte{animation:gv-flotte 2.4s ease-in-out infinite alternate}
@keyframes gv-flotte{from{transform:translateY(-1px)}to{transform:translateY(1.4px)}}
`;
