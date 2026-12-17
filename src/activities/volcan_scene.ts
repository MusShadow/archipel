// Le volcan d'Octave, refait pour les retours de l'essai (lot D) : une coupe vivante que l'enfant manipule.
// La scène est peinte par l'atelier (scripts/illustration/volcan_vivant.py), dans un repère de 280 × 160 rendu trois
// fois plus grand : le plateau d'Octave à gauche, le volcan coupé au milieu (x = 150), la plage et la mer à droite.
// Ses calques bougent avec les marionnettes (src/design/marionnette.ts) : la fontaine de lave, les coulées qui
// descendent, le nuage de cendres, les bombes de lave ; puis la lave qui refroidit (pierre noire), la nouvelle terre
// dans la mer, les plantes qui repoussent. Octave, en combinaison argentée, réagit : il regarde, montre, s'étonne,
// s'émerveille, réfléchit. En continu et en douceur : des bulles dans la poche de magma, de la fumée au cratère, de la
// vapeur où la lave chaude touche la mer. « Réduire les animations » : rien ne bouge, chaque état est posé d'un coup.
import { image, srcDe } from "../design/dessins";
import { activable, etincelles, scene, sujet as sujetScene, type Geste, type Scene } from "../design/marionnette";
import { h } from "../ui";

export const VV = { w: 280, h: 160, k: 3 };
export const VV_CHEMINEE = { x: 150, top: 42, bottom: 126, w: 13 };
export const VV_POCHE = { cx: 150, cy: 138, rx: 42, ry: 14 };
export const VV_CRATERE = { x: 150, y: 41 };
// Les coulées, du cratère jusqu'en bas (la droite jusqu'à la mer) : elles se découvrent le long de ces tracés.
export const VV_COULEE_D = "M163 41 C172 48 182 58 192 69 C202 80 212 91 222 100 C228 103 232 104 238 104.4";
export const VV_COULEE_G = "M137 41 C130 48 121 58 112 69 C106 76 100 83 97 88.5";
// Le soleil du « temps qui passe » : il traverse le ciel, de gauche à droite.
export const VV_SOLEIL = { x0: 24, x1: 256, y: 30, haut: 16, r: 12 };
export type Pose = "regarde" | "montre" | "waouh" | "oh" | "pense";
const POSES: Pose[] = ["regarde", "montre", "waouh", "oh", "pense"];
export type PartieVolcan = "chambre" | "cheminee" | "cratere" | "coulee" | "cendres";
export const PART_LABEL: Record<PartieVolcan, string> = {
  chambre: "La poche de magma", cheminee: "La cheminée", cratere: "Le cratère", coulee: "La lave", cendres: "Le nuage de cendres",
};
// Les zones touchables, généreuses (78 px et plus sur l'iPad, en portrait aussi) : la cheminée cède au cratère en haut.
const HIT_D = "M176 53 C186 63 196 74 206 85 C214 94 222 100 230 103";
const HIT_G = "M124 54 C118 62 110 72 104 80 C101 84 99 86 98 87";
export const VV_ZONES: Record<PartieVolcan, string> = {
  chambre: `<rect class="hit" x="104" y="122" width="92" height="34" rx="14" fill="none" pointer-events="all"/>`,
  cheminee: `<rect class="hit" x="135" y="56" width="30" height="68" fill="none" pointer-events="all"/>`,
  coulee: [HIT_D, HIT_G].map((d) => `<path class="hit" d="${d}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="30" stroke-linecap="round" pointer-events="stroke"/>`).join(""),
  cratere: `<rect class="hit" x="128" y="29" width="44" height="29" rx="9" fill="none" pointer-events="all"/>`,
  cendres: `<rect class="hit" x="106" y="0" width="88" height="29" rx="10" fill="none" pointer-events="all"/>`,
};
const ORDRE_ZONES: PartieVolcan[] = ["chambre", "cheminee", "coulee", "cratere", "cendres"];

const r1 = (n: number) => Math.round(n * 100) / 100;
/** Une image de l'atelier du volcan vivant, en balise SVG, à sa place dans le repère 280 × 160. */
export function imageVV(nom: string, extra = ""): string {
  const im = image(`volcan-vivant/${nom}`);
  if (!im) return "";
  const [x, y, l, ht] = im.boite.map((v) => v / VV.k);
  return `<image href="${srcDe(im)}" x="${r1(x)}" y="${r1(y)}" width="${r1(l)}" height="${r1(ht)}" preserveAspectRatio="none"${extra}/>`;
}
const sujet = sujetScene;

const reduit = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const lisse = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export type EtatVolcan = "calme" | "eruption" | "apres" | "habille";
export interface CoupeVivante {
  el: HTMLElement; svg: SVGSVGElement; sc: Scene;
  /** Octave change de pose (fondu court) ; saut : il sautille. ms : il revient ensuite à « regarde ». */
  pose: (p: Pose, saut?: boolean, ms?: number) => void;
  /** Le magma dans la cheminée, de 0 (en bas) à 1 (au cratère). */
  niveau: (v: number) => void;
  /** L'éruption : la fontaine jaillit, les coulées descendent, le nuage monte, des bombes volent. */
  eruption: () => Promise<void>;
  /** La lave refroidit, de 0 (chaude) à 1 (pierre noire, nouvelle terre, plantes). */
  refroidir: (p: number) => void;
  /** Le soleil du temps qui passe, à la place p (de 0 à 1) le long de sa course. */
  soleil: (p: number) => void;
  /** Lot D bis : la partie touchée réagit (la poche bouillonne, une lueur monte la cheminée, le cratère fume, une
   *  goutte de lave descend la coulée, des cendres retombent). */
  reagir: (partie: string) => void;
  stop: () => void;
}

export { activable } from "../design/marionnette";

/** La coupe vivante. etat : « calme » (avant l'éruption : le magma attend), « apres » (la lave a coulé, le nuage est
 *  là), « eruption » (comme « calme », l'éruption se jouera). parties : les zones touchables (data-t). soleil : le
 *  soleil du temps qui passe (« la lave refroidit »). */
export function coupeVivante(o: { etat: EtatVolcan; parties?: boolean; soleil?: boolean; label?: string; interactif?: boolean }): CoupeVivante {
  const apres = o.etat === "apres";
  const { x: cx, top, bottom, w } = VV_CHEMINEE;
  const masques = `<defs><linearGradient id="vv-magma" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#E8504A"/><stop offset=".42" stop-color="#FF7F50"/>`
    + `<stop offset=".5" stop-color="#FFC145"/><stop offset=".58" stop-color="#FF7F50"/><stop offset="1" stop-color="#E8504A"/></linearGradient>`
    + `<mask id="vv-masque-d" maskUnits="userSpaceOnUse" x="0" y="0" width="${VV.w}" height="${VV.h}"><path class="vv-trace" d="${VV_COULEE_D} L250 106" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round"/></mask>`
    + `<mask id="vv-masque-g" maskUnits="userSpaceOnUse" x="0" y="0" width="${VV.w}" height="${VV.h}"><path class="vv-trace" d="${VV_COULEE_G} L92 92" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round"/></mask></defs>`;
  const x0 = cx - w / 2;
  const bulles = [0, 1, 2, 3].map((i) => `<circle class="vv-bulle" style="animation-delay:${i * 0.9}s" cx="${128 + i * 15}" cy="${140 + (i % 2) * 4}" r="${1.4 + (i % 2) * 0.5}" fill="#FFE9A8"/>`).join("");
  const fumees = [0, 1, 2].map((i) => `<g class="vv-bouffee" style="animation-delay:${i * 1.4}s">${sujet("volcan-vivant/fumee", 150 + (i - 1) * 4, 30, 16)}</g>`).join("");
  const vapeurs = [0, 1].map((i) => `<g class="vv-bouffee vv-vapeur" style="animation-delay:${0.6 + i * 1.6}s">${sujet("volcan-vivant/vapeur", 240 + i * 6, 100, 13)}</g>`).join("");
  const sc = scene([VV.w, VV.h], [
    { nom: "defs", svg: masques },
    { nom: "fond", svg: imageVV("fond") },
    { nom: "pierre-g", svg: imageVV("coulee-g-pierre"), etat: { o: 0 } },
    { nom: "pierre-d", svg: imageVV("coulee-d-pierre"), etat: { o: 0 } },
    { nom: "coulee-g", svg: imageVV("coulee-g", ` mask="url(#vv-masque-g)"`), etat: { o: apres ? 1 : 0 } },
    { nom: "coulee-d", svg: imageVV("coulee-d", ` mask="url(#vv-masque-d)"`), etat: { o: apres ? 1 : 0 } },
    { nom: "terre", svg: imageVV("terre-neuve"), pivot: [236, 104], etat: { o: 0, s: 0.6 } },
    { nom: "plantes", svg: imageVV("plantes"), etat: { o: 0 } },
    { nom: "magma", svg: `<rect class="vmagma" x="${x0 + 1.4}" y="${top}" width="${w - 2.8}" height="${bottom - top}" fill="url(#vv-magma)"/>`
      + `<rect class="vmagma-l" x="${x0 + 5.6}" y="${top}" width="1.8" height="${bottom - top}" fill="#FFE07A" opacity=".55"/>`, etat: { o: 1 } },
    { nom: "cratere", svg: imageVV("cratere-lave"), etat: { o: apres ? 1 : 0 } },
    { nom: "bulles", svg: `<g class="vv-bulles">${bulles}</g>` },
    { nom: "nuage", svg: imageVV("nuage"), pivot: [150, 30], etat: { o: apres ? 1 : 0 } },
    { nom: "fontaine", svg: imageVV("fontaine"), pivot: [150, 41], etat: { o: 0, s: 0.2 } },
    { nom: "fumee", svg: `<g class="vv-fumees">${fumees}</g>`, etat: { o: apres ? 1 : 0 } },
    { nom: "vapeur", svg: `<g class="vv-vapeurs">${vapeurs}</g>`, etat: { o: 0 } },
    ...POSES.map((p) => ({ nom: `octave-${p}`, svg: imageVV(`octave-${p}`), pivot: [38, 104] as [number, number], etat: { o: p === "regarde" ? 1 : 0 } })),
    ...(o.soleil ? [{ nom: "soleil", svg: `<g class="vv-soleil" role="button" tabindex="0" aria-label="Le soleil : touche-le pour faire passer le temps">${sujet("carte/soleil", VV_SOLEIL.x0, VV_SOLEIL.y, VV_SOLEIL.r * 2.4)}`
      + `<circle class="hit" cx="${VV_SOLEIL.x0}" cy="${VV_SOLEIL.y}" r="${VV_SOLEIL.r + 4}" fill="none" pointer-events="all"/></g>`, pivot: [VV_SOLEIL.x0, VV_SOLEIL.y] as [number, number] }] : []),
    ...(o.parties ? [{ nom: "zones", svg: ORDRE_ZONES.map((t) => `<g data-t="${t}" class="vpart" role="button" tabindex="0" aria-label="${PART_LABEL[t]}">${VV_ZONES[t]}</g>`).join("") }] : []),
  ], { cls: "vv-svg", label: o.label ?? "Un volcan coupé en deux", interactif: !!(o.parties || o.soleil || o.interactif) });
  // Octave est dans la scène : l'hôte du coin de l'écran s'efface (un seul Octave à la fois)
  const el = h("div", { class: `vv${apres ? " vv-apres" : ""}`, "data-sans-hote": "" });
  el.appendChild(sc.el);
  const svg = sc.el;
  svg.querySelectorAll<SVGElement>("[role=button]").forEach(activable);
  let posee: Pose = "regarde";
  let retour: ReturnType<typeof setTimeout> | undefined;
  const pose = (p: Pose, saut = false, ms = 0) => {
    clearTimeout(retour);
    const g: Geste[] = [];
    const avant = posee;
    if (p !== avant) {
      // Un fondu sans transparence : la pose du dessus apparaît (ou s'efface) sur l'autre, qui reste pleine ; on ne voit
      // jamais le décor à travers Octave, ni deux Octave l'un sur l'autre.
      if (POSES.indexOf(p) > POSES.indexOf(avant)) {
        g.push({ p: `octave-${p}`, de: 0, a: 200, vers: { o: 1 } }, { p: `octave-${avant}`, de: 200, a: 201, vers: { o: 0 } });
      } else {
        g.push({ p: `octave-${p}`, de: 0, a: 1, vers: { o: 1 } }, { p: `octave-${avant}`, de: 0, a: 200, vers: { o: 0 } });
      }
      posee = p;
    }
    // il sautille : les deux poses ensemble, pendant le fondu
    if (saut) for (const nom of new Set([`octave-${avant}`, `octave-${p}`])) {
      g.push({ p: nom, de: 0, a: 180, vers: { y: -7 }, courbe: "sortie" }, { p: nom, de: 180, a: 420, vers: { y: 0 }, courbe: "chute" });
    }
    void sc.jouer(g);
    if (ms) retour = setTimeout(() => { if (svg.isConnected) pose("regarde"); }, ms);
  };
  const niveau = (v: number) => {
    const y = bottom - Math.max(0, Math.min(1, v)) * (bottom - top);
    svg.querySelectorAll<SVGRectElement>(".vmagma, .vmagma-l").forEach((r) => { r.setAttribute("y", y.toFixed(1)); r.setAttribute("height", (bottom - y).toFixed(1)); });
  };
  niveau(o.etat === "apres" ? 1 : 0.06);
  // La lave qui descend : le tracé du masque se dessine (comme un doigt qui suit la pente).
  const devoiler = (de: number, ms: number) => {
    svg.querySelectorAll<SVGPathElement>(".vv-trace").forEach((p, i) => {
      const L = typeof p.getTotalLength === "function" ? p.getTotalLength() : 0;
      if (!L || typeof p.animate !== "function" || reduit()) return;
      p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = `${L}`;
      p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: ms + i * 200, delay: de, easing: "ease-out", fill: "forwards" });
    });
  };
  const eruption = async () => {
    el.classList.add("vv-eruption");
    const g: Geste[] = [
      { p: "cratere", de: 0, a: 200, vers: { o: 1 } },
      { p: "fontaine", de: 150, a: 600, vers: { o: 1, s: 1 }, courbe: "rebond" },
      { p: "coulee-d", de: 250, a: 300, vers: { o: 1 } }, { p: "coulee-g", de: 350, a: 400, vers: { o: 1 } },
      { p: "nuage", de: 450, a: 1300, vers: { o: 1 }, courbe: "sortie" },
      { p: "fumee", de: 1200, a: 1600, vers: { o: 1 } },
      { p: "vapeur", de: 1500, a: 1900, vers: { o: 1 } },
      // la fontaine retombe un peu, et reste
      { p: "fontaine", de: 1900, a: 2600, vers: { s: 0.8, o: 0 }, courbe: "entree" },
    ];
    // trois bombes de lave : elles montent, puis retombent sur les pentes
    const bombes: [number, number, number][] = [[118, 62, 700], [186, 58, 820], [104, 74, 940]];
    bombes.forEach(([bx, by, de], i) => {
      const nom = `bombe-${i}`;
      sc.ajouter({ nom, svg: sujet("volcan-vivant/bombe", 150, 34, 7), pivot: [150, 34], etat: { o: 0 } }, "fontaine"); // devant le nuage
      const dx = bx - 150, haut = -22 - i * 4;
      g.push({ p: nom, de, a: de + 60, vers: { o: 1 } },
        { p: nom, de, a: de + 700, vers: { x: dx, r: 260 * Math.sign(dx) }, courbe: "lin" },
        { p: nom, de, a: de + 300, vers: { y: haut }, courbe: "sortie" },
        { p: nom, de: de + 300, a: de + 700, vers: { y: by - 34 }, courbe: "entree" },
        { p: nom, de: de + 700, a: de + 900, vers: { o: 0 } });
    });
    devoiler(250, 1300);
    await sc.jouer(g);
    el.classList.remove("vv-eruption");
  };
  const refroidir = (p: number) => {
    const t = lisse(0.15, 0.85, p);
    for (const c of ["d", "g"]) { sc.poser(`coulee-${c}`, { o: 1 - t }); sc.poser(`pierre-${c}`, { o: t }); }
    sc.poser("cratere", { o: 1 - lisse(0, 0.6, p) });
    niveau(1 - 0.85 * lisse(0.1, 0.9, p)); // l'éruption est finie : le magma redescend dans la cheminée
    sc.poser("terre", { o: lisse(0.3, 0.8, p), s: 0.6 + 0.4 * lisse(0.3, 0.9, p) });
    sc.poser("plantes", { o: lisse(0.72, 0.98, p) });
    sc.poser("vapeur", { o: 1 - lisse(0.35, 0.75, p) });
    sc.poser("fumee", { o: 1 - lisse(0.2, 0.7, p) });
  };
  const soleil = (p: number) => {
    const { x0, x1, haut } = VV_SOLEIL;
    sc.poser("soleil", { x: (x1 - x0) * p, y: -haut * Math.sin(Math.PI * p) });
  };
  // Lot D bis : chaque partie touchée réagit, environ une seconde, sous Octave et sous les zones.
  let nReac = 0;
  const reagir = (partie: string) => {
    const g: Geste[] = [], noms: string[] = [];
    const ajoute = (svgPiece: string, pivot: [number, number], etat: Partial<{ x: number; y: number; s: number; o: number }> = { o: 0 }) => {
      const nom = `reac-${nReac++}`;
      sc.ajouter({ nom, svg: svgPiece, pivot, etat }, `octave-${POSES[0]}`);
      noms.push(nom);
      return nom;
    };
    if (partie === "chambre") {
      [[124, 1.8], [138, 2.3], [152, 1.6], [166, 2.1], [178, 1.7]].forEach(([x, r], i) => {
        const n = ajoute(`<circle cx="${x}" cy="${143 - (i % 2) * 4}" r="${r}" fill="#FFE9A8"/>`, [x, 143]);
        const de = i * 90;
        g.push({ p: n, de, a: de + 120, vers: { o: 1 } }, { p: n, de, a: de + 760, vers: { y: -15 - (i % 3) * 3, s: 1.3 }, courbe: "sortie" },
          { p: n, de: de + 560, a: de + 760, vers: { o: 0 } });
      });
    } else if (partie === "cheminee") {
      const n = ajoute(`<ellipse cx="${cx}" cy="${bottom - 4}" rx="${w / 2 - 2}" ry="8" fill="#FFE07A" opacity=".85"/>`, [cx, bottom - 4]);
      g.push({ p: n, de: 0, a: 140, vers: { o: 1 } }, { p: n, de: 0, a: 900, vers: { y: top - bottom + 12 }, courbe: "doux" }, { p: n, de: 760, a: 900, vers: { o: 0 } });
    } else if (partie === "cratere") {
      [-5, 5].forEach((dx, i) => {
        const n = ajoute(sujet("volcan-vivant/fumee", cx + dx, 30, 15), [cx + dx, 30], { o: 0, s: 0.6 });
        const de = i * 220;
        g.push({ p: n, de, a: de + 160, vers: { o: 0.95 } }, { p: n, de, a: de + 900, vers: { y: -22, x: dx * 1.6, s: 1.4 }, courbe: "sortie" },
          { p: n, de: de + 650, a: de + 900, vers: { o: 0 } });
      });
    } else if (partie === "coulee") {
      const n = ajoute(`<circle cx="166" cy="46" r="4.2" fill="#FFE07A"/><circle cx="166" cy="46" r="2.2" fill="#FFF6C8"/>`, [166, 46]);
      const etapes: [number, number][] = [[185, 62], [205, 82], [225, 99], [238, 104]];
      g.push({ p: n, de: 0, a: 120, vers: { o: 1 } });
      etapes.forEach(([x, y], i) => g.push({ p: n, de: 120 + i * 200, a: 320 + i * 200, vers: { x: x - 166, y: y - 46 }, courbe: "lin" }));
      g.push({ p: n, de: 860, a: 1000, vers: { o: 0 } });
    } else if (partie === "cendres") {
      [[124, 24], [134, 30], [146, 27], [156, 31], [166, 25], [176, 29], [140, 33]].forEach(([x, y], i) => {
        const n = ajoute(`<circle cx="${x}" cy="${y}" r="1.5" fill="#7D8597"/>`, [x, y]);
        const de = i * 50;
        g.push({ p: n, de, a: de + 100, vers: { o: 1 } }, { p: n, de, a: de + 850, vers: { y: 26 + (i % 3) * 4, x: (i % 2 ? 3 : -3) }, courbe: "entree" },
          { p: n, de: de + 680, a: de + 850, vers: { o: 0 } });
      });
    }
    if (g.length) void sc.jouer(g).then(() => noms.forEach((n) => sc.retirer(n)));
  };
  return { el, svg, sc, pose, niveau, eruption, refroidir, soleil, reagir, stop: () => { clearTimeout(retour); sc.stop(); } };
}

/** Octave qui s'habille (question du métier) : sa partie de la scène, en grand. etat : ce qu'il porte déjà. */
export type Tenue = "nu" | "combi" | "casque" | "masque";
export const TENUES: Tenue[] = ["nu", "combi", "casque", "masque"];
export function octaveHabille(porte: Tenue): { el: HTMLElement; mettre: (t: Tenue) => Promise<void>; montrer: (habit: "combi" | "casque") => Promise<void> } {
  const sc = scene([VV.w, VV.h], TENUES.map((t) => ({ nom: t, svg: imageVV(`habille-${t}`), pivot: [38, 104] as [number, number], etat: { o: t === porte ? 1 : 0 } })),
    { cls: "vv-habille-svg", vue: [6, 44, 64, 64], label: "Octave, le volcanologue" });
  const el = h("div", { class: "vv-habille", "data-sans-hote": "" });
  el.appendChild(sc.el);
  let actuel = porte;
  return {
    el,
    mettre: async (t: Tenue) => {
      if (t === actuel) return;
      const g: Geste[] = [{ p: actuel, de: 120, a: 380, vers: { o: 0 } }, { p: t, de: 120, a: 380, vers: { o: 1 } },
        { p: t, de: 380, a: 560, vers: { y: -4 }, courbe: "sortie" }, { p: t, de: 560, a: 900, vers: { y: 0 }, courbe: "chute" },
        ...etincelles(sc, 38, t === "combi" ? 88 : t === "casque" ? 62 : 76, 80, 9)];
      actuel = t;
      await sc.jouer(g);
    },
    // ce qui le protège brille : des étincelles sur sa combinaison ou sur son casque, et un petit saut
    montrer: async (habit) => {
      await sc.jouer([{ p: actuel, de: 120, a: 300, vers: { y: -4 }, courbe: "sortie" }, { p: actuel, de: 300, a: 640, vers: { y: 0 }, courbe: "chute" },
        ...etincelles(sc, 38, habit === "combi" ? 88 : 60, 60, 10, 5)]);
    },
  };
}

export const VOLCAN_VIVANT_CSS = `
.vv{position:relative;width:min(96vw,calc((100vh - var(--btn) * 2 - 170px) * 280 / 160));aspect-ratio:280/160;flex:0 0 auto;border-radius:24px;overflow:hidden;border:2px solid var(--bord,#E4D9C5);box-shadow:var(--ombre-douce,0 6px 18px rgba(39,48,67,.12))}
.vv svg{touch-action:none}
.vv .vpart{cursor:pointer;-webkit-tap-highlight-color:transparent}
.vv .vpart rect.hit{transition:fill .2s}
.vv [role=button]:focus{outline:none}
.vv .vpart:focus-visible rect.hit,.vv .vv-soleil:focus-visible .hit{stroke:#12737B;stroke-width:2.4;stroke-dasharray:none}
.vv .vpart:focus-visible path.hit{stroke:#12737B;stroke-opacity:.5}
.vv .vpart.hint rect.hit{fill:rgba(255,193,69,.22);stroke:#FFC145;stroke-width:1.6;stroke-dasharray:4 3}
.vv .vpart.hint path.hit{stroke:#FFC145;stroke-opacity:.28}
.vv .vpart.glowing rect.hit{fill:rgba(255,193,69,.35);stroke:#FFC145;stroke-width:2;animation:vpulse 1.2s ease-in-out infinite}
.vv .vpart.glowing path.hit{stroke:#FFC145;stroke-opacity:.45;animation:vpulse 1.2s ease-in-out infinite}
.vv .vpart.right rect.hit{fill:rgba(52,179,122,.25);stroke:#34B37A;stroke-width:2;animation:none}
.vv .vpart.right path.hit{stroke:#34B37A;stroke-opacity:.4;animation:none}
.vv.hinted [data-t="chambre"] rect.hit{fill:rgba(255,193,69,.3);stroke:#FFC145;stroke-width:2;animation:vpulse 1.2s ease-in-out infinite}
.vv.vv-eruption svg{animation:vshake .08s linear 12 alternate}
.vv-bulle{transform-box:fill-box;transform-origin:50% 50%;animation:vv-bulle 3.6s ease-in infinite;opacity:0}
@keyframes vv-bulle{0%{transform:translateY(0) scale(.6);opacity:0}25%{opacity:.9}80%{opacity:.7}100%{transform:translateY(-7px) scale(1.2);opacity:0}}
.vv-bouffee{transform-box:fill-box;transform-origin:50% 100%;animation:vv-bouffee 4.2s ease-out infinite;opacity:0}
.vv-vapeur{animation-duration:3.4s}
@keyframes vv-bouffee{0%{transform:translate(0,4px) scale(.55);opacity:0}20%{opacity:.85}100%{transform:translate(6px,-26px) scale(1.5);opacity:0}}
.vv-soleil{cursor:grab}
.vv .vfinger{position:absolute;font-size:max(40px,calc(var(--u) * 64));line-height:1;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(39,48,67,.25))}
.vv .vfinger.vf-soleil{animation:vf-soleil 2.2s ease-in-out 3 both}
@keyframes vf-soleil{0%{left:8%;opacity:0}15%{opacity:1}80%{left:82%;opacity:1}100%{left:86%;opacity:0}}
.vv-habille{width:max(150px,calc(var(--u) * 250));aspect-ratio:1/1;flex:0 0 auto}
/* Lot F : l'intrus, les outils d'Octave (à glisser), Octave se trompe (la partie qu'il montre, entourée sans clignoter ;
   la coupe un peu plus basse, pour laisser la place à « oui » et « non ») */
.vv .vpart.montree rect.hit{fill:rgba(255,193,69,.16);stroke:#FFC145;stroke-width:2.2}
.vv .vpart.montree path.hit{stroke:#FFC145;stroke-opacity:.34}
.vv .vintrus-im{filter:drop-shadow(0 0 .7px #fff) drop-shadow(0 0 .7px #fff) drop-shadow(0 1.2px 1.2px rgba(39,48,67,.35))}
.vv .vintrus{pointer-events:none} /* lot G : le dessin de l'intrus ne prend pas le doigt ; sa zone, par-dessus, le prend */
.vv.vv-attend .vpart .hit{pointer-events:none}
.vv.vv-attend .vpart{cursor:default}
.verreur-wrap{display:flex;align-items:center;justify-content:center;gap:max(12px,calc(var(--u) * 24));width:100%;min-width:0}
.verreur-wrap .vv.vv-court{flex:1 1 0;min-width:0;width:auto;max-width:calc((100vh - var(--btn) * 2 - 170px) * 280 / 160)}
.verreur{flex-direction:column;flex:0 0 auto;width:auto;margin:0}
@media (orientation:portrait){.verreur-wrap{flex-direction:column}.verreur{flex-direction:row;width:100%}
  .verreur-wrap .vv.vv-court{flex:0 0 auto;max-width:none;width:min(96vw,calc((100vh - var(--btn) * 2 - 210px - max(84px,calc(var(--u) * 118))) * 280 / 160))}}
.verreur .pickcard.labelled{flex-direction:row;min-height:0;height:max(84px,calc(var(--u) * 118));width:max(220px,calc(var(--u) * 340));gap:max(8px,calc(var(--u) * 14));padding:0 max(44px,calc(var(--u) * 60)) 0 max(12px,calc(var(--u) * 20))}
.verreur .wart{width:max(52px,calc(var(--u) * 80));height:max(52px,calc(var(--u) * 80));font-size:max(52px,calc(var(--u) * 80));display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.verreur .lab{font-size:max(18px,calc(var(--u) * 28));text-align:left}
.verreur .pouce-bas .wart{transform:rotate(180deg)}
.vv .voutil{position:absolute;z-index:3;transform:translate(-50%,-50%);width:max(78px,9.5%);aspect-ratio:1/1;padding:0;border-radius:50%;
  background:radial-gradient(circle at 40% 32%,#FFFFFF 0%,#FFF7EA 70%,#F6EAD5 100%);border:2px solid var(--bord,#E4D9C5);box-shadow:var(--ombre-posee,0 3px 8px rgba(39,48,67,.18));
  display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent}
.vv .voutil>svg,.vv .voutil>.emo{width:74%;height:74%;font-size:1px}
.vv .voutil>.emo img{width:100%;height:100%;margin:0}
.vv .voutil.tenu{cursor:grabbing;transform:translate(-50%,-50%) scale(1.08);box-shadow:0 10px 22px rgba(39,48,67,.28)}
.vv .voutil.revient{transition:left var(--duree-long,400ms) var(--courbe-douce,ease),top var(--duree-long,400ms) var(--courbe-douce,ease),background-color .3s}
.vv .voutil.pose{background:transparent;border-color:transparent;box-shadow:none;cursor:default}
.vv .voutil-drone.pose{animation:vdrone 2.6s ease-in-out .5s infinite alternate}
@keyframes vdrone{from{transform:translate(-50%,-50%)}to{transform:translate(-50%,-58%)}}
.vv .voutil:focus-visible{outline:3px solid #12737B;outline-offset:3px}
/* la présentation : Octave qui s'habille, en grand, et le dessin du chapitre */
.vintro{gap:max(10px,calc(var(--u) * 26))}
.vintro-scene{width:min(78vw,max(300px,calc(var(--u) * 560)));aspect-ratio:420/300;flex:0 0 auto}
.vintro-oct{display:block;width:max(110px,calc(var(--u) * 190));height:max(130px,calc(var(--u) * 220));flex:0 0 auto}
/* les questions du volcan : des dessins plus grands */
.volc-q{display:contents}
.volc-q .wpanel .wart.big,.volc-q .wstep.plain .wart.big{width:max(110px,calc(var(--u) * 200));height:max(110px,calc(var(--u) * 200))}
.volc-q .wcard .wart{width:max(76px,calc(var(--u) * 132));height:max(76px,calc(var(--u) * 132))}
.volc-q .wstep .wart{width:max(64px,calc(var(--u) * 118));height:max(64px,calc(var(--u) * 118))}
.vtenue{padding:max(6px,calc(var(--u) * 10)) max(14px,calc(var(--u) * 30))}
.volc-q .choices.attend{pointer-events:none}
/* lot D bis : les scènes du début et de la fin de la partie */
.vscene{display:flex;align-items:center;justify-content:center;flex:0 0 auto;max-width:100%}
/* le grand tri : Basile revient du marché */
.tintro-scene{width:min(84vw,max(320px,calc(var(--u) * 680)));aspect-ratio:480/210;flex:0 0 auto}
@media (prefers-reduced-motion: reduce){.vv-bulle,.vv-bouffee{opacity:.7;transform:none}}
`;
