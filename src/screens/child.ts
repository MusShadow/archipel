// Écrans de l'enfant : accueil, carte de l'archipel, gommettes, coin calme, carnet, coucher du soleil.
import { ACTIVITIES, ISLAND_SPOKEN, META_BY_ID, dortEncore, stickerArt } from "../activities";
import { app } from "../app";
import { FACES, ISLANDS } from "../art_static";
import { DEFIS, DEFIS_PREMIERS_PAS, knownSet } from "../content";
import { makeRng, suggestMissions, type ActivityId, type DomainId } from "../core";
import { DRAWING_BY_ID, drawingSVG } from "../drawings";
import { cap } from "../flags";
import { emoji } from "../lexique";
import { activityScreen, isAvailable, type ActivityModule, type RoundSummary, type StickerSpec } from "../host";
import { MOUVEMENTS, type IleId } from "../design/jetons";
import { COMPETENCES_PREMIERS_PAS, activiteOuverte, premiersPas } from "../parcours";
import { ilesV2 } from "../iles";
import { nav } from "../nav";
import { sfx, speech, voice, type Profile } from "../services";
import { ICON_PATHS, fly, h, icon, medallion, roundBtn, sleep, wobble } from "../ui";
import { longPress, parentGate, sheet } from "./common";
import { grandDepart } from "./depart";
import { PLUME_CADRE, bienvenueIle, ecranIle, plumeAnime } from "./ile";
import { compagnonHTML, imgEl, imgHTML, srcDe } from "../design/dessins";
import { boutonRond, bullePlume, ruban } from "../design/composants";
import { ELEMENTS, PERSONNAGES } from "../illustrations";
import { drawPicker, mirrorScreen } from "./draw";
import { storyShelf } from "./histoires";
import { myFlagSVG, myFlagScreen } from "./myflag";
import { carnetScreen } from "./carnet";

/** Ce que dit Plume quand un enfant touche son nom alors que le temps de jeu est fini. */
export const PLUME_SE_REPOSE = "Plume se repose. On repart en voyage plus tard !";
// Le jour (local) d'une date, « AAAA-M-J » : la présentation des lieux d'une île, une fois par jour.
const jourDe = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const MOON = '<svg viewBox="0 0 40 40" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="20" cy="20" r="19" fill="#273043"/><path d="M24 8 A13 13 0 1 0 32 28 A10 10 0 1 1 24 8 Z" fill="#FFC145"/></svg>';
const PICO = `<svg viewBox="0 0 84 84" aria-hidden="true" style="display:block;width:100%;height:100%">${FACES.pico ?? ""}</svg>`;

export function registerChildScreens() {
  nav.start = startScreen;
  nav.map = () => mapScreen();
}

// ---------- Accueil : qui part en voyage ? ----------
export function startScreen() {
  const d = app.data;
  if (!d.profiles.length) { nav.setup(); return; }
  if (app.session) app.endSession();
  const kids = h("div", { class: "kids" });
  const lock = h("button", { type: "button", class: "lockbtn", "aria-label": "Espace parent : maintenir appuyé" },
    h("span", { class: "ring" }, h("span", { style: "width:30px;height:30px;display:flex;align-items:center;justify-content:center", html: icon("lock", "#273043", 2.2) })),
    h("span", {}, "Parent : maintenir"));
  // La plage (livraison 2) : Plume accueille, chaque enfant retrouve son compagnon coiffé de son chapeau.
  const screen = h("div", { class: "screen start plage" },
    imgEl("accueil/plage", "plage-fond"),
    h("div", { class: "plage-plume" }, plumeAnime(0.74)),
    h("h1", { class: "title" }, "Archipel"),
    h("div", { class: "sub" }, ruban({ texte: "Qui part en voyage ?", ile: "port" })),
    kids, lock);
  for (const p of d.profiles) {
    const resting = (p.restUntil ?? 0) > Date.now();
    const b = h("button", { type: "button", class: "kid", "aria-label": resting ? `${p.name}, Plume se repose` : p.name },
      h("span", { class: "av", html: compagnonHTML(p.avatar, p.color) }),
      h("span", { class: "nm" }, p.name),
      resting ? h("span", { class: "moon", html: MOON }) : null);
    b.addEventListener("click", () => choose(p, resting));
    kids.appendChild(b);
  }
  longPress(lock, 1200, () => parentGate(screen, () => nav.parent()));

  function choose(p: Profile, resting: boolean) {
    sfx.unlock(true); sfx.tap();
    if (!resting) { begin(p); return; }
    const until = new Date(p.restUntil!).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    // Lot F : sans le prénom (l'enfant qui touche son nom n'est pas forcément le dernier qui a joué) : toujours la voix
    // de Plume, jamais celle de l'appareil.
    speech.say(PLUME_SE_REPOSE);
    const s = sheet(screen,
      h("div", { class: "sheet-perso", html: imgHTML("plume-pense") }),
      h("p", { class: "title", style: "font-size:max(24px,calc(var(--u) * 34));margin:0" }, "Plume se repose. On repart plus tard !"),
      h("p", { class: "muted", style: "margin:0" }, `Pause jusqu'à ${until}. Un adulte peut ouvrir une nouvelle séance.`),
      h("div", { class: "row" },
        h("button", { type: "button", class: "bigbtn alt", onclick: () => s.close() }, "D'accord"),
        h("button", {
          type: "button", class: "bigbtn", onclick: () => {
            s.close();
            parentGate(screen, () => { p.restUntil = undefined; app.save(); begin(p); }, "Nouvelle séance");
          },
        }, "Adulte : débloquer")));
  }
  function begin(p: Profile) {
    d.activeId = p.id;
    app.save();
    app.startSession();
    if (!p.departDone) grandDepart(p, () => mapScreen(), (back) => calmScreen(back));
    else mapScreen();
  }
  app.show(screen);
}

// ---------- Carte de l'archipel ----------
// En portrait, les îles sont redistribuées sur deux colonnes (même dessin, autre position).
const PORTRAIT: Record<string, [number, number]> = { mots: [410, 285], nombres: [215, 510], enigmes: [612, 500], coeur: [228, 740], atelier: [602, 750], port: [200, 975], decouvertes: [608, 965] };
const isPortrait = () => window.innerHeight > window.innerWidth * 1.1;
// Le soleil de la séance glisse sur son arc ; la lune attend au bout (livraison 2 : soleil et lune de l'atelier).
function sunSVG(f: number, portrait = false) {
  const SUN = { cx: portrait ? 430 : 590, cy: 92, rx: 120, ry: 62 };
  const a = Math.PI * (1 - f);
  const sx = SUN.cx + SUN.rx * Math.cos(a), sy = SUN.cy - SUN.ry * Math.sin(a);
  const P = (x: number) => x.toFixed(1);
  let s = "";
  if (f > 0.01) s += `<path d="M${SUN.cx - SUN.rx} ${SUN.cy} A${SUN.rx} ${SUN.ry} 0 0 1 ${P(sx)} ${P(sy)}" fill="none" stroke="#FFC145" stroke-width="6" stroke-linecap="round"/>`;
  if (f < 0.99) s += `<path d="M${P(sx)} ${P(sy)} A${SUN.rx} ${SUN.ry} 0 0 1 ${SUN.cx + SUN.rx} ${SUN.cy}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-dasharray="0.1 12"/>`;
  const astre = (nom: string, x: number, y: number, k: number, cx: number, cy: number) => {
    const im = ELEMENTS[nom];
    if (!im) return "";
    const [bx, by, bw, bh] = im.boite;
    return `<image href="${srcDe(im)}" x="${P(x + (bx - cx) * k)}" y="${P(y + (by - cy) * k)}" width="${P(bw * k)}" height="${P(bh * k)}"/>`;
  };
  s += astre("carte/lune", SUN.cx + SUN.rx, SUN.cy, 0.42, 50, 50);
  s += astre("carte/soleil", sx, sy, 0.72, 50, 50);
  return s;
}

const CHECK = '<svg viewBox="0 0 34 34" aria-hidden="true" style="display:block;width:100%;height:100%"><circle cx="17" cy="17" r="15" fill="#34B37A" stroke="#fff" stroke-width="3"/><path d="M9 17 l5 5 l10 -10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icone = (nom: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="a-ico">${ICON_PATHS[nom] ?? ""}</svg>`;

// Une île de la carte : son dessin (atelier), son nom, l'anneau de la mission, la coche d'une île visitée.
function ileCarte(isl: (typeof ISLANDS)[number], [cx, cy]: [number, number], o: { mission: boolean; sleeping: boolean; done: boolean }): HTMLElement {
  const im = ELEMENTS[`carte/ile-${isl.id}`];
  const [bx, by, bw, bh] = im.boite;
  const [fx, fy] = im.points!.centre;
  const x0 = cx - (bx + fx * bw) + bx, y0 = cy - (by + fy * bh) + by; // coin de l'image sur la carte
  const ox = fx * bw, oy = fy * bh; // centre de l'île dans le bouton
  const aria = `${isl.label}${o.sleeping ? ", endormie" : ""}${o.mission ? ", mission proposée" : ""}${o.done ? ", déjà visitée" : ""}`;
  const rx = isl.rx + 30, ry = isl.ry + 30;
  return h("button", { type: "button", class: `ile-carte${o.sleeping ? " sleep" : ""}${o.mission ? " mission" : ""}`, "data-isl": isl.id, "aria-label": aria,
    style: `left:${x0}px;top:${y0}px;width:${bw}px;height:${bh}px` },
    o.mission ? h("span", { class: "ile-anneau", style: `left:${ox - rx}px;top:${oy - ry + 10}px;width:${2 * rx}px;height:${2 * ry}px`,
      html: `<svg viewBox="0 0 ${2 * rx} ${2 * ry}" aria-hidden="true"><ellipse cx="${rx}" cy="${ry}" rx="${rx - 5}" ry="${ry - 5}"/></svg>` }) : null,
    h("img", { class: "ile-img", src: srcDe(im), alt: "", draggable: "false" }),
    o.done ? h("span", { class: "ile-fait", style: `left:${ox + isl.rx * 0.62}px;top:${oy - isl.ry * 0.95}px`, html: CHECK }) : null,
    o.sleeping ? h("span", { class: "zzz", style: `left:${ox - isl.rx * 0.6}px;top:${oy - isl.ry}px` }, h("i", null, "z"), h("i", null, "z")) : null,
    // Ce qui répond au doigt : l'île et son repère (une ellipse, pas le rectangle de l'image), et son nom, au-dessus
    // des îles voisines. Le bouton lui-même laisse passer les appuis.
    h("span", { class: "ile-zone", style: `left:${ox - isl.rx - 18}px;top:${oy - 20 - isl.ry - 50}px;width:${2 * (isl.rx + 18)}px;height:${2 * (isl.ry + 50)}px` }),
    h("span", { class: "ile-nom", style: `left:${ox}px;top:${oy + isl.ry + 16}px` }, h("i", { style: `background:${isl.color}` }), isl.label));
}

// Ce qu'on trouve sur chaque île : les activités d'exercices, et quelques écrans à part (dessin, miroir,
// histoires, drapeau de son île, coin calme).
interface Entry {
  id: string; island: string; title: string; card: string; pitch: string;
  mod?: ActivityModule<any>; open?: (back: (sticker?: StickerSpec) => void) => void;
  available?: (p: Profile) => boolean; lockedReason?: string;
  plan?: { id: ActivityId; domain: DomainId; skills: string[] };
}
const MIRROR_CARD = `<svg viewBox="0 0 60 44" aria-hidden="true" style="display:block;width:1.3em;height:.95em"><path d="M30 4 V40" stroke="#5B6475" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/><path d="M28 22 C20 6 6 8 6 18 C6 28 18 30 28 26" fill="#8C6BE0" stroke="#273043" stroke-width="2"/><path d="M32 22 C40 6 54 8 54 18 C54 28 42 30 32 26" fill="#8C6BE0" stroke="#273043" stroke-width="2"/></svg>`;
// « Premiers pas » (D32) : seulement les activités de ce parcours ; les écrans à part gardés sont le dessin, le miroir et
// le coin calme. Une île sans activité dort sur la carte.
const A_PART_PREMIERS_PAS = ["dessin", "miroir", "calme"];
function entries(p: Profile): Entry[] {
  const mods: Entry[] = ACTIVITIES.filter((a) => activiteOuverte(a.id, p)).map((a) => ({ id: a.id, island: a.island, title: a.title, card: a.card, pitch: a.pitch, mod: a, available: a.available ? (q: Profile) => a.available!(q) : undefined, lockedReason: a.lockedReason, plan: { id: a.id, domain: a.domain, skills: a.skills } }));
  const aPart = (e: Entry) => !premiersPas(p) || A_PART_PREMIERS_PAS.includes(e.id);
  const flag = p.myFlag ?? { layout: "v3", colors: ["bleu", "jaune", "vert"], symbol: "etoile", symbolColor: "blanc" };
  return [...mods, ...([
    { id: "dessin", island: "atelier", title: "Dessine pas à pas", card: `<span style="display:block;width:1.1em;height:1.1em">${drawingSVG(DRAWING_BY_ID.chat, { stroke: 3 })}</span>`, pitch: "Dessine pas à pas, pour apprendre à faire de vrais dessins avec Kiki.", open: (back) => drawPicker(back), plan: { id: "dessin", domain: "atelier", skills: META_BY_ID.dessin.skills } },
    { id: "miroir", island: "atelier", title: "Le miroir de Kiki", card: MIRROR_CARD, pitch: "Le miroir de Kiki, pour dessiner des deux côtés à la fois.", open: (back) => mirrorScreen(() => back()) },
    { id: "histoires", island: "mots", title: "Mes histoires", card: emoji("📖"), pitch: "Mes histoires, pour lire les histoires écrites rien que pour toi.", available: (q) => q.stories.length > 0, lockedReason: "Demande à un adulte de t'écrire une histoire, dans l'espace parent.", open: (back) => storyShelf(back), plan: { id: "histoires", domain: "lecture", skills: META_BY_ID.histoires.skills } },
    { id: "monDrapeau", island: "port", title: "Le drapeau de mon île", card: `<span style="display:block;width:1.3em;height:.9em">${myFlagSVG(flag)}</span>`, pitch: "Le drapeau de ton île, pour inventer ton propre drapeau.", open: (back) => myFlagScreen(() => back()) },
    { id: "calme", island: "coeur", title: "Le coin calme", card: `<span style="display:block;width:1em;height:1em">${PICO}</span>`, pitch: "Le coin calme, pour respirer avec Pico.", open: (back) => calmScreen(() => back()) },
  ] as Entry[]).filter(aPart)];
}
const islandOf = (id: string) => META_BY_ID[id]?.island ?? "";
const ok = (e: Entry, p: Profile) => !e.available || e.available(p);

// Missions du jour : deux activités choisies par le planificateur (révisions dues, compétences « à la frontière »,
// équilibre entre domaines, objectifs du parent), sur deux îles différentes si possible.
function missionsFor(p: Profile): string[] {
  const list = entries(p).filter((e) => e.plan && ok(e, p));
  // « Premiers pas » : le moteur ne regarde que les compétences de ce parcours, sinon celles qu'on n'y travaille jamais
  // restent « à la frontière », et la même activité est proposée tous les jours
  const plan = suggestMissions({
    activities: list.map((e) => (premiersPas(p) && e.id !== "dessin" ? { ...e.plan!, skills: e.plan!.skills.filter((s) => COMPETENCES_PREMIERS_PAS.includes(s)) } : e.plan!)),
    skills: p.skills, minutesByDomain: app.minutesThisWeek(p), goals: p.goals, now: Date.now(),
  }, Math.random, list.length);
  const out: string[] = [];
  for (const id of plan) if (out.length < 2 && !out.some((o) => islandOf(o) === islandOf(id))) out.push(id);
  return out;
}

export { entries as lieuxDe, missionsFor as missionsPour };

let lastLine = "";
function say(line: string) { lastLine = line; return speech.say(line); }

export function mapScreen(after?: { sticker?: StickerSpec }) {
  const p = app.profile;
  if (!p) { nav.start(); return; }
  if (!app.session) app.startSession();
  const s = app.session!;
  if (app.timeUp() && !after?.sticker) { sessionEnd(); return; }

  const all = entries(p);
  const active = new Set(all.map((e) => e.island));
  const missionActs = missionsFor(p);
  const missions = missionActs.map(islandOf);
  const visited = s.activities.map(islandOf);
  // La carte (livraison 2) : la mer, les sept îles dessinées à leur place, Plume qui vole vers la mission proposée.
  const wrap = h("div", { class: "mapwrap carte" });
  const mer = imgEl("carte/mer", "carte-mer");
  const cadre = h("div", { class: "carte-cadre" });
  wrap.append(mer, cadre);
  let portrait = isPortrait();
  let plumeVole: HTMLElement | null = null;
  // Livraison 4 : quand l'enfant choisit une île, Plume s'envole vers elle avant que l'île s'ouvre.
  let volerVers: (id: string) => Promise<void> = () => Promise.resolve();
  const draw = () => {
    const [L, H] = portrait ? [820, 1180] : [1180, 820];
    cadre.style.width = `${L}px`; cadre.style.height = `${H}px`;
    const pos = (isl: (typeof ISLANDS)[number]): [number, number] => (portrait ? PORTRAIT[isl.id] : [isl.cx, isl.cy]);
    const iles = ISLANDS.map((isl) => ileCarte(isl, pos(isl), { mission: missions.includes(isl.id), sleeping: !active.has(isl.id), done: visited.includes(isl.id) }));
    const ciel = h("div", { class: "carte-ciel", "aria-hidden": "true",
      html: `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}"><g id="sun">${sunSVG(app.sessionFraction(), portrait)}</g></svg>` });
    // Plume part de son perchoir (en haut à gauche) et vole vers la première mission ; sa bulle la suit.
    // Elle se pose au-dessus de l'île (en haut à droite, sous le soleil pour l'île des Mots) : le nom reste lisible.
    const cible = ISLANDS.find((i) => i.id === missions[0]);
    const depart: [number, number] = portrait ? [150, 170] : [330, 150];
    const perche = (i: (typeof ISLANDS)[number]): [number, number] => {
      const [x, y] = pos(i);
      return i.id === "mots" && !portrait ? [x - i.rx * 0.9, y - i.ry] : [x + i.rx * 0.35, y - i.ry - 20];
    };
    const arrivee: [number, number] = cible ? perche(cible) : depart;
    const e = 0.42, f = e / (PERSONNAGES["plume-piece-corps"].echelle ?? 0.9);
    const vol = plumeAnime(e);
    vol.style.cssText = `position:absolute;left:${-PLUME_CADRE.ax * f}px;top:${-PLUME_CADRE.ay * f}px;width:${PLUME_CADRE.l * f}px;height:${PLUME_CADRE.h * f}px`;
    // la bulle se pose près de Plume, là où elle ne cache ni le nom d'une île ni les boutons du haut de l'écran
    const B = 92, marge = 8;
    const noms = ISLANDS.map((i) => { const [x, y] = pos(i); const w = i.label.length * 9.5 + 44; return { x: x - w / 2, y: y + i.ry + 16, w, h: 30 }; });
    const coins = [{ x: 0, y: 0, w: 130, h: 120 }, { x: L - 250, y: 0, w: 250, h: 120 }];
    // de préférence, elle ne couvre aucune île, pas même celle de la mission (on la toucherait en voulant toucher l'île) ;
    // sinon, au moins aucune autre île
    const corps = (i: (typeof ISLANDS)[number]) => { const [x, y] = pos(i); return { x: x - i.rx, y: y - i.ry - 30, w: 2 * i.rx, h: 2 * i.ry + 30 }; };
    const toutes = ISLANDS.map(corps);
    const autres = ISLANDS.filter((i) => i !== cible).map(corps);
    type Rect = { x: number; y: number; w: number; h: number };
    const croise = (r: Rect, o: Rect) => r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h;
    const libre = (r: Rect, obstacles: Rect[]) => r.x >= marge && r.y >= marge && r.x + r.w <= L - marge && r.y + r.h <= H - marge
      && !obstacles.some((o) => croise(r, o));
    const places: [number, number, "gauche" | "droite"][] = [[-30, -162, "gauche"], [56, -112, "gauche"], [-150, -112, "droite"], [64, -20, "gauche"], [-160, -20, "droite"],
      [-60, -150, "gauche"], [0, -200, "gauche"], [-110, -170, "droite"], [80, -150, "gauche"]];
    const rect = ([dx, dy]: [number, number, string]): Rect => ({ x: arrivee[0] + dx, y: arrivee[1] + dy, w: B, h: B });
    const [bx, by, queue] = places.find((c) => libre(rect(c), [...noms, ...coins, ...toutes]))
      ?? places.find((c) => libre(rect(c), [...noms, ...coins, ...autres]))
      ?? places.find((c) => libre(rect(c), [...noms, ...coins])) ?? places[0];
    const bulle = bullePlume({ queue });
    bulle.dataset.plume = "1";
    bulle.style.cssText = `position:absolute;left:${bx}px;top:${by}px`;
    plumeVole = h("div", { class: "carte-plume" }, vol, bulle);
    // Plume regarde là où elle va : elle se retourne si elle vole vers la gauche, et reprend sa pose en se posant.
    let ici: [number, number] = depart;
    const placer = (x: number, y: number) => {
      plumeVole!.classList.toggle("vers-gauche", x < ici[0] - 4);
      ici = [x, y];
      plumeVole!.style.transform = `translate(${x}px,${y}px)`;
    };
    plumeVole.addEventListener("transitionend", (ev) => { if (ev.propertyName === "transform") plumeVole?.classList.remove("vers-gauche"); });
    plumeVole.style.transform = `translate(${depart[0]}px,${depart[1]}px)`;
    cadre.replaceChildren(...iles, ciel, plumeVole);
    const reduit = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduit) { ici = arrivee; plumeVole.style.transform = `translate(${arrivee[0]}px,${arrivee[1]}px)`; }
    else requestAnimationFrame(() => requestAnimationFrame(() => { plumeVole?.classList.add("en-vol"); placer(...arrivee); }));
    volerVers = (id) => new Promise<void>((fini) => {
      const isl = ISLANDS.find((i) => i.id === id);
      const pv = plumeVole;
      if (!isl || !pv || !pv.isConnected || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)) { fini(); return; }
      const [tx, ty] = perche(isl);
      // d'où elle part vraiment (elle peut être encore en vol vers la mission)
      const m = typeof DOMMatrixReadOnly === "function" ? new DOMMatrixReadOnly(getComputedStyle(pv).transform) : null;
      const [x0, y0] = m && !m.isIdentity ? [m.e, m.f] : ici;
      ici = [x0, y0];
      const d = Math.hypot(tx - x0, ty - y0);
      pv.classList.add("choix"); // la bulle s'efface : Plume part
      if (d < 12) { pv.classList.add("bond"); window.setTimeout(fini, MOUVEMENTS.long); return; }
      const duree = Math.round(Math.min(MOUVEMENTS.volChoixMax, Math.max(MOUVEMENTS.volChoixMin, MOUVEMENTS.volChoixMin + d * 0.45)));
      pv.style.setProperty("--duree-vol", `${duree}ms`);
      pv.classList.add("vers-choix");
      placer(tx, ty);
      window.setTimeout(fini, duree + 40);
    });
    ajuster();
  };
  const ajuster = () => {
    const W = wrap.clientWidth || window.innerWidth, H = wrap.clientHeight || window.innerHeight;
    const k = portrait ? Math.min(W / 820, H / 1180) : Math.min(W / 1180, H / 820);
    cadre.style.transform = `translate(-50%, -50%) scale(${k})`;
  };
  draw();
  const onResize = () => { if (isPortrait() !== portrait) { portrait = !portrait; draw(); } else ajuster(); };
  window.addEventListener("resize", onResize);
  requestAnimationFrame(ajuster);

  const hud = (cls: string, aria: string, rond: string, cap: string) =>
    h("button", { type: "button", class: `hudbtn ${cls}`, "aria-label": aria }, h("span", { class: "a-rond", html: rond }), h("span", { class: "cap" }, cap));
  const carnetBtn = hud("hud-carnet", "Ouvrir mon carnet d'explorateur", icone("book"), "Carnet");
  const calmBtn = hud("hud-calme", "Aller au coin calme", icone("leaf"), "Coin calme");
  const meBtn = hud("hud-moi", `${p.name} : arrêter le voyage`, compagnonHTML(p.avatar, p.color), p.name);
  const screen = h("div", { class: "screen" }, wrap,
    h("div", { class: "hud l" }, meBtn),
    h("div", { class: "hud r" }, carnetBtn, calmBtn),
    app.data.settings.accompanied ? h("div", { class: "tip maptip" }, h("span", { class: "ic", html: icon("sound", "#12737B", 2) }), h("span", { html: "<b>Astuce parent</b> : laissez-le choisir parmi les îles entourées ; Plume les annonce à voix haute." })) : null);

  let leaving = false;
  const timer = window.setInterval(() => {
    const sunG = wrap.querySelector("#sun");
    if (sunG) sunG.innerHTML = sunSVG(app.sessionFraction(), portrait);
    if (app.timeUp() && !leaving && !screen.querySelector(".overlay")) {
      leaving = true;
      say("Le soleil se couche sur l'archipel…").then(() => sleep(400)).then(() => sessionEnd());
    }
  }, 3000);

  const go = (fn: () => void) => { if (leaving) return; leaving = true; fn(); };
  // Pendant que Plume vole vers l'île choisie (et dès qu'on quitte la carte), plus rien ne répond : ni les autres îles,
  // ni Plume, ni les boutons du bas.
  wrap.addEventListener("click", (e) => {
    if (leaving) return;
    const t = e.target as Element;
    if (t.closest("[data-plume]")) { sfx.tap(); say(lastLine || "Choisis une île !"); return; }
    const g = t.closest("[data-isl]");
    if (g) tapIsland(g.getAttribute("data-isl")!, g);
  });
  carnetBtn.addEventListener("click", () => { if (leaving) return; sfx.tap(); go(() => carnetScreen(() => mapScreen())); });
  calmBtn.addEventListener("click", () => { if (leaving) return; sfx.tap(); go(() => calmScreen(() => mapScreen())); });
  const affichee = performance.now();
  meBtn.addEventListener("click", () => {
    if (leaving) return;
    if (performance.now() - affichee < 380) return; // deuxième appui sur « Retour à la carte », au même endroit
    sfx.tap();
    say(`Tu veux arrêter le voyage, ${p.name} ?`);
    const sh = sheet(screen,
      h("p", { class: "title", style: "font-size:max(24px,calc(var(--u) * 34));margin:0" }, "Arrêter le voyage ?"),
      h("div", { class: "row" },
        h("button", { type: "button", class: "bigbtn", onclick: () => { sh.close(); go(() => sessionEnd({ early: true })); } }, "Oui, on range"),
        h("button", { type: "button", class: "bigbtn alt", onclick: () => sh.close() }, "Non, je joue")));
  });

  function tapIsland(id: string, g: Element) {
    if (leaving) return; // Plume vole déjà vers une île : la première choisie l'emporte
    g.classList.remove("tapped"); void (g as HTMLElement).offsetWidth; g.classList.add("tapped");
    const acts = all.filter((e) => e.island === id);
    if (!acts.length) { sfx.soft(); say(dortEncore(id)); return; }
    sfx.tap();
    const advised = acts.find((a) => missionActs.includes(a.id)) ?? acts.find((a) => a.plan && ok(a, p!)) ?? acts.find((a) => ok(a, p!));
    // Île dessinée : Plume s'envole vers elle, puis son écran s'ouvre (chaque lieu y ouvre son activité). Pendant le vol,
    // les autres appuis sont ignorés : la première île choisie l'emporte.
    if (dessinee(id, acts)) {
      leaving = true;
      volerVers(id).then(() => { leaving = false; go(() => islandScreen(id as IleId, acts, advised)); });
      return;
    }
    if (acts.length === 1 && ok(acts[0], p!)) { go(() => open(acts[0])); return; }
    islandSheet(id, acts, advised);
  }

  // Une île, plusieurs activités : l'enfant choisit ; celle que Plume conseille est entourée.
  function islandSheet(id: string, acts: Entry[], advised: Entry | undefined) {
    const isl = ISLANDS.find((x) => x.id === id)!;
    const cards = acts.map((a) => {
      const can = ok(a, p!);
      const b = h("button", { type: "button", class: `actcard${can ? "" : " locked"}${a === advised ? " advised" : ""}`, "data-act": a.id, "aria-label": can ? a.title : `${a.title}, pas encore ouverte` },
        h("span", { class: "actart", html: a.card }),
        h("span", { class: "acttitle" }, a.title),
        a === advised ? h("span", { class: "advice" }, "Plume conseille") : null,
        can ? null : h("span", { class: "lockic", html: icon("lock", "#5B6475", 2.2) }));
      b.addEventListener("click", () => {
        if (!can) { sfx.soft(); say(a.lockedReason ?? "Cette activité s'ouvrira bientôt."); return; }
        sfx.tap(); sh.close(); go(() => open(a));
      });
      return b;
    });
    const sh = sheet(screen,
      h("div", { class: "row", style: "gap:12px" },
        h("span", { style: "width:max(56px,calc(var(--u) * 72));height:max(56px,calc(var(--u) * 72));display:block", html: medallion(isl.host) }),
        h("p", { class: "title", style: "font-size:max(24px,calc(var(--u) * 36));margin:0" }, isl.label)),
      h("div", { class: "actcards" }, ...cards),
      h("button", { type: "button", class: "bigbtn alt", onclick: () => { sh.close(); say("Choisis une île !"); } }, "Retour à la carte"));
    const pitches = acts.filter((a) => ok(a, p!)).map((a) => a.pitch).join(" ");
    say(`${cap(ISLAND_SPOKEN[id])} ! ${pitches}${advised ? ` Je te conseille : ${advised.title.toLowerCase()}.` : ""}`);
  }

  app.show(screen, () => { window.clearInterval(timer); window.removeEventListener("resize", onResize); });

  if (after?.sticker) {
    stickerRitual(screen, carnetBtn, after.sticker, () => {
      if (app.timeUp()) { leaving = true; sessionEnd(); return; }
      greet();
    });
  } else greet();

  function greet() {
    const names = missions.map((i) => ISLAND_SPOKEN[i]);
    let line: string;
    if (!s.greeted) {
      s.greeted = true;
      line = `Bonjour ${p!.name} ! Aujourd'hui, je te propose ${names.join(" ou ")}. Où veux-tu aller ?`;
      // Le mot enregistré par le parent passe d'abord, s'il existe.
      if (voice.has("bonjour")) { lastLine = line; voice.play("bonjour").then(() => { if (!leaving) speech.say(line); }); return; }
    } else if (app.sessionFraction() > 0.75 && !s.warned) {
      s.warned = true;
      line = "Le soleil commence à descendre : encore une petite mission, et on rentre !";
    } else {
      line = pick(["Où va-t-on maintenant ?", "Quelle île veux-tu visiter ?", `Je te propose ${names.join(" ou ")}.`]);
    }
    say(line);
  }
}

// ---------- Écran d'une île dessinée : chaque lieu ouvre son activité ----------
// L'île n'a son écran que si chacune de ses activités y a son lieu dessiné ; sinon, la fenêtre de la v1.
function dessinee(id: string, acts: Entry[]): boolean {
  const q = ilesV2()[id as IleId]?.quartiers[0];
  return !!q?.decor && acts.every((a) => q.lieux.some((l) => l.ids.includes(a.id)));
}

function islandScreen(id: IleId, acts: Entry[], advised: Entry | undefined) {
  const p = app.profile!;
  const byId = new Map(acts.map((a) => [a.id, a]));
  let leaving = false, run = 0;
  const go = (fn: () => void) => { if (leaving) return; leaving = true; run++; fn(); };
  const conseil = advised ? `Je te conseille : ${advised.title.toLowerCase()}.` : "";
  // Pendant le fondu, la carte est encore visible : un deuxième appui sur l'île ne doit pas ouvrir un lieu.
  const ouverture = performance.now();
  const choisir = (actId: string, el: HTMLElement) => {
    const e = byId.get(actId);
    if (!e || leaving || performance.now() - ouverture < 380) return;
    if (!ok(e, p)) { sfx.soft(); wobble(el); run++; say(e.lockedReason ?? "Cette activité s'ouvrira bientôt."); return; }
    sfx.tap();
    go(() => open(e));
  };
  const { el, vivant } = ecranIle(ilesV2()[id], {
    conseil: advised?.id,
    titre: (a) => byId.get(a)?.title,
    cache: (a) => !byId.has(a) && premiersPas(p), // hors de son parcours : le lieu reste un décor
    disponible: (a) => { const e = byId.get(a); return !!e && ok(e, p); },
    onLieu: choisir,
    onRetour: () => { sfx.tap(); go(() => mapScreen()); },
    onEcoute: () => { sfx.tap(); accueil(true); },
    onPlume: () => { sfx.tap(); run++; say(conseil || "Touche un lieu pour commencer."); },
  });
  el.classList.add("screen");
  // Le soleil se couche pendant qu'on regarde l'île : comme sur la carte, on rentre.
  const timer = window.setInterval(() => {
    if (!app.timeUp() || leaving) return;
    leaving = true; run++;
    say("Le soleil se couche sur l'archipel…").then(() => sleep(400)).then(() => sessionEnd());
  }, 3000);
  app.show(el, () => { leaving = true; run++; window.clearInterval(timer); vivant?.arreter(); });
  accueil();

  // Plume souhaite la bienvenue ; l'hôte salue au moment où elle dit qu'il fait coucou. À la première visite du jour
  // (ou quand on redemande avec l'oreille), elle présente chaque lieu : son étiquette brille pendant qu'elle en parle.
  // Puis elle conseille. Une courte pause entre les phrases : on a le temps de regarder l'île.
  async function accueil(complet = false) {
    const r = ++run;
    const pills = new Map(Array.from(el.querySelectorAll<HTMLElement>(".a-pastille[data-act]")).map((b) => [b.dataset.act!, b]));
    const vues = (p.ilesPresentees ??= {});
    const presenter = complet || vues[id] !== jourDe(Date.now());
    const [bienvenue, coucou] = bienvenueIle(id);
    const lignes: { t: string; act: string; pause: number; salut?: boolean }[] = [
      { t: bienvenue, act: "", pause: 500 },
      ...(coucou ? [{ t: coucou, act: "", pause: 700, salut: true }] : []),
      ...(presenter ? acts.filter((a) => ok(a, p)).map((a) => ({ t: a.pitch, act: a.id, pause: 400 })) : []),
      ...(conseil ? [{ t: conseil, act: "", pause: 0 }] : []),
    ];
    const dernier = [...lignes].reverse().find((l) => l.act);
    for (const l of lignes) {
      if (r !== run) return;
      const b = pills.get(l.act);
      if (l.salut) vivant?.coucou();
      b?.classList.add("saying");
      await say(l.t);
      b?.classList.remove("saying");
      // tous les lieux ont été présentés : c'est fait pour aujourd'hui (un départ avant la fin, on présentera encore)
      if (l === dernier && r === run) { vues[id] = jourDe(Date.now()); app.save(); }
      if (l.pause) await sleep(l.pause);
    }
  }
}

function open(e: Entry) {
  if (e.mod) { launch(e.mod); return; }
  e.open?.((sticker) => mapScreen({ sticker }));
}
function launch(mod: ActivityModule<any>) {
  const p = app.profile!;
  const { el, cleanup } = activityScreen(mod, (summary, reason) => {
    if (reason === "calm") { calmScreen(() => mapScreen()); return; }
    const sticker = summary && reason === "done" && deservesSticker(p, mod, summary) ? mod.sticker(summary, ctxFor(p)) : undefined;
    mapScreen({ sticker });
  });
  app.show(el, cleanup);
}

// Gommette : jamais promise à l'avance ; elle dit ce qui a été fait (découverte, persévérance…).
function deservesSticker(p: Profile, mod: ActivityModule<any>, s: RoundSummary) {
  if (s.items < Math.min(3, mod.items)) return false;
  const firstOfKind = !p.stickers.some((st) => st.kind === mod.sticker(s, ctxFor(p)).kind);
  return firstOfKind || s.learned.length > 0 || s.helped >= 2 || Math.random() < 0.5;
}
const ctxFor = (p: Profile) => ({ profile: p, rng: makeRng(Date.now() >>> 0), known: knownSet(p.knownK), now: Date.now() });

function stickerRitual(host: HTMLElement, target: HTMLElement, spec: StickerSpec, done: () => void) {
  const p = app.profile!;
  // Livraison 3 : la gommette arrive dans sa lumière, sous un ruban ; on la touche (ou le bouton) pour la ranger.
  const art = h("button", { type: "button", class: "sticker-big pop", "aria-label": "Ranger la gommette dans mon carnet", html: spec.svg });
  const ov = h("div", { class: "overlay gommette-rituel" },
    ruban({ texte: "Une gommette pour ton carnet !", ile: "atelier" }),
    h("div", { class: "gommette-lumiere" }, h("span", { class: "gommette-rayons", "aria-hidden": "true" }), art),
    h("button", { type: "button", class: "bigbtn", onclick: () => store() }, h("span", { style: "width:34px;height:34px;display:flex;align-items:center;justify-content:center", html: icon("book", "#fff", 2.4) }), "Dans mon carnet"));
  host.appendChild(ov);
  sfx.sticker();
  say(`${spec.reason} Touche-la pour la ranger dans ton carnet.`);
  art.addEventListener("click", () => store());
  let stored = false;
  async function store() {
    if (stored) return;
    stored = true;
    const st = { t: Date.now(), kind: spec.kind, ref: spec.ref, reason: spec.reason };
    p.stickers.push(st);
    app.session?.stickers.push(st);
    app.save();
    sfx.tap();
    ov.style.background = "transparent";
    await fly(art, target, 650);
    ov.remove();
    done();
  }
}

// ---------- Coin calme : respirer avec Pico ----------
// Livraison 3 : un décor doux peint, Pico entier assis sur son tapis, les yeux fermés. Il gonfle un peu à
// l'inspiration et se repose à l'expiration ; un halo clair grandit et rapetisse derrière lui (rien ne clignote).
export function calmScreen(back: () => void) {
  app.pause("calme");
  let alive = true;
  const word = h("p", { class: "calme-mot", "aria-live": "polite" }, "");
  const scene = h("div", { class: "calme-cadre", "aria-hidden": "true" },
    imgEl("calme/fond", "calme-fond"),
    h("div", { class: "calme-halo" }),
    h("div", { class: "calme-pico" }, imgEl("calme/pico", "p-ferme"), imgEl("calme/pico-content", "p-content")));
  const actions = h("div", { class: "row calme-actions", style: "min-height:var(--btn)" });
  const leave = () => { if (!alive) return; alive = false; app.resume("calme"); back(); };
  const screen = h("div", { class: "screen calme2" }, scene,
    h("div", { class: "calme-contenu" },
      h("div", { class: "top" },
        boutonRond({ icone: "map", etiquette: "Retour à la carte", onclick: () => leave() }),
        ruban({ texte: "Le coin calme de Pico", ile: "coeur" }),
        h("div", { style: "width:var(--btn)" })),
      word, actions));
  const ajuster = () => {
    const W = screen.clientWidth || window.innerWidth, H = screen.clientHeight || window.innerHeight;
    scene.style.transform = `translate(-50%, -50%) scale(${Math.max(W / 1194, H / 834)})`;
  };
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(ajuster).observe(screen);
  requestAnimationFrame(ajuster);

  async function cycles(n: number) {
    scene.classList.remove("fini");
    for (let i = 0; i < n && alive; i++) {
      scene.className = "calme-cadre in"; word.textContent = "Inspire…"; sfx.breathIn();
      speech.say(i === 0 ? "Inspire doucement par le nez, comme pour sentir une fleur." : "Inspire…", 0.8);
      await sleep(MOUVEMENTS.inspire);
      if (!alive) return;
      scene.className = "calme-cadre out"; word.textContent = "Souffle…";
      speech.say(i === 0 ? "Et souffle tout doucement, comme pour faire danser une bougie." : "Souffle…", 0.8);
      await sleep(MOUVEMENTS.souffle);
    }
    if (!alive) return;
    scene.className = "calme-cadre fini";
    word.textContent = "Ça va mieux ?";
    speech.say("Ça va mieux ?");
    actions.replaceChildren(
      h("button", { type: "button", class: "bigbtn", onclick: () => leave() }, "Oui, je repars !"),
      h("button", { type: "button", class: "bigbtn alt", onclick: () => { actions.replaceChildren(); cycles(3); } }, "Encore un peu"));
  }
  app.show(screen, () => { alive = false; app.resume("calme"); });
  speech.say("Bienvenue dans le coin calme. On respire avec Pico.").then(() => { if (alive) cycles(3); });
}

// ---------- Fin de séance : le soleil se couche, un défi pour la maison ----------
export function sessionEnd(opts: { early?: boolean } = {}) {
  const p = app.profile;
  if (!p) { nav.start(); return; }
  const s = app.session;
  const done = s?.activities ?? [];
  const defis = (id: string) => (premiersPas(p) ? DEFIS_PREMIERS_PAS[id] : undefined) ?? DEFIS[id] ?? [];
  const pool = done.flatMap(defis);
  const defi = pick(pool.length ? pool : [...(premiersPas(p) ? defis("chants") : DEFIS.syllabes), ...defis("marche")]);
  const stickers = s?.stickers ?? [];
  const rest = !opts.early && app.timeUp();
  app.endSession(rest);
  const title = opts.early ? "À bientôt sur l'archipel !" : "Le soleil se couche sur l'archipel";
  // Livraison 3 : un coucher de soleil peint ; le soleil descend doucement derrière l'horizon (une seule fois).
  const fond = ELEMENTS["fin/soleil"];
  const horizon = Number(fond?.infos?.horizon ?? 470), sx = Number(fond?.infos?.x ?? 742);
  const cadre = h("div", { class: "fin-cadre", "aria-hidden": "true" },
    imgEl("fin/coucher", "fin-fond"),
    h("div", { class: "fin-horizon", style: `height:${horizon}px` }, imgEl("fin/soleil", "fin-soleil")));
  (cadre.querySelector(".fin-soleil") as HTMLElement).style.cssText = `left:${sx - 120}px;top:${horizon - 140}px`;
  const contenu = h("div", { class: "fin-contenu" },
    ruban({ texte: title, ile: "coeur" }),
    stickers.length ? h("div", { class: "fin-gommettes", "aria-label": "Gommettes gagnées pendant ce voyage" },
      ...stickers.map((st, i) => h("span", { class: "fin-gommette", style: `--angle:${((i * 37) % 9) - 4}deg;--i:${i}`, html: stickerArt(st.kind, st.ref) }))) : null,
    h("div", { class: "fin-bas" },
      h("div", { class: "fin-plume", html: imgHTML("plume-salut") }),
      h("div", { class: "fin-bulle" }, h("b", {}, "Ton défi pour la maison"), h("span", {}, defi))),
    h("button", { type: "button", class: "bigbtn fin-bouton", onclick: () => { sfx.tap(); nav.start(); } }, "Au revoir Plume !"));
  const screen = h("div", { class: "screen fin" }, cadre, contenu);
  const ajuster = () => {
    const W = screen.clientWidth || window.innerWidth, H = screen.clientHeight || window.innerHeight;
    cadre.style.transform = `translate(-50%, -50%) scale(${Math.max(W / 1194, H / 834)})`;
  };
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(ajuster).observe(screen);
  requestAnimationFrame(ajuster);
  app.show(screen);
  sfx.sunset();
  const words = `${opts.early ? "Merci pour ce voyage" : "Le soleil se couche. Bravo pour ce beau voyage"}, ${p.name} ! Ton défi pour la maison : ${defi}`;
  speech.say(words).then(() => (voice.has("aurevoir") ? voice.play("aurevoir") : undefined));
}
