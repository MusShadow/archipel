// Île des Nombres — « Le marché de Basile » : quantités, compléments à 10, dizaines et unités.
import { nombreDeChoix } from "../parcours";
import type { ActivityModule, Item, View } from "../host";
import { imageImagier } from "../imagier";
import { urlImage } from "../images";
import { ELEMENTS } from "../illustrations";
import { imgImagier } from "../lexique";
import { glow, h, icon } from "../ui";
import { emojiStickerSVG } from "./chants";

type Kind = "voir" | "donner" | "complement" | "dizaines" | "preparer";
interface MarketItem extends Item { kind: Kind; n: number; fruit: string; have?: number; tens?: number; units?: number; choices?: number[] }

// Les fruits du marché (retours de l'essai, lot B) : Basile ne vend plus seulement des pommes. Chaque manche prend le
// fruit que l'enfant n'a pas vu depuis le plus longtemps (ctx.objets, d'une séance à l'autre) ; les nombres restent
// l'exercice. Tous féminins : « une seule poire », « Oui, une orange ! ».
export interface Fruit { id: string; e: string; un: string; des: string; de: string; pas: string }
export const FRUITS: Fruit[] = [
  { id: "pomme", e: "🍎", un: "pomme", des: "pommes", de: "de pommes", pas: "pas de pomme" },
  { id: "poire", e: "🍐", un: "poire", des: "poires", de: "de poires", pas: "pas de poire" },
  { id: "orange", e: "🍊", un: "orange", des: "oranges", de: "d'oranges", pas: "pas d'orange" },
];
const FRUIT: Record<string, Fruit> = Object.fromEntries(FRUITS.map((f) => [f.id, f]));
const fruitDe = (it: { fruit?: string }) => FRUIT[it.fruit ?? ""] ?? FRUITS[0];
const choisirFruit = (vus?: Record<string, number>) => [...FRUITS].sort((a, b) => (vus?.[a.id] ?? 0) - (vus?.[b.id] ?? 0))[0];
const fruits = (n: number, f: Fruit) => `${n} ${n > 1 ? f.des : f.un}`;
// La consigne d'une manche, pour son fruit.
function consigne(it: { kind: Kind; n: number; have?: number }, f: Fruit) {
  switch (it.kind) {
    case "voir": return `Combien ${f.de} vois-tu ? Touche le bon nombre.`;
    case "donner": return `Basile voudrait ${fruits(it.n, f)}. Mets ${fruits(it.n, f)} dans le panier, puis touche la coche.`;
    case "complement": return `Il y a ${fruits(it.have!, f)} dans la cagette. Combien en faut-il encore pour en avoir 10 ?`;
    case "dizaines": return `Chaque sac contient 10 ${f.des}. Combien ${f.de} en tout ?`;
    default: return `Prépare ${fruits(it.n, f)} pour Basile. Un sac, c'est 10 ${f.des}.`;
  }
}

// Livraison 4 : les objets du marché sont dessinés (atelier : scripts/illustration/jeux.py), comme les nénuphars.
// Les fruits sont ceux de l'imagier ; le sac de dix est en toile de jute, l'appli écrit « 10 » sur son étiquette.
export const IMG: Record<string, string> = Object.fromEntries(FRUITS.map((f) => [f.id, imgImagier(imageImagier(f.e)!.fichier)]));
const POMME = IMG.pomme;
const dessin = (nom: string) => urlImage(`illustrations/${ELEMENTS[nom].fichier}`);
const pc = (f: number) => `${Math.round(f * 10000) / 100}%`;
export function sacHTML() {
  const [ex, ey] = ELEMENTS["activites/sac-10"].points?.etiquette ?? [0.5, 0.69];
  return `<span class="sac10" aria-hidden="true"><img src="${dessin("activites/sac-10")}" alt="" draggable="false"><b style="left:${pc(ex)};top:${pc(ey)}">10</b></span>`;
}
// Où poser les pommes dans la corbeille ronde : le milieu du fond, et jusqu'où l'on peut s'en écarter (fractions de l'image).
function fondCorbeille() {
  const e = ELEMENTS["activites/corbeille"];
  const [cx, cy] = e.points?.centre ?? [0.5, 0.41];
  // le fond visible de la corbeille est une ellipse d'environ 0,40 × 0,35 de l'image : à ces écarts, quatre pommes
  // (0,2 de la largeur chacune) tiennent dedans sans se toucher.
  return { cx, cy, dx: 0.325, dy: 0.3625 };
}
// Dispositions de dé pour voir sans compter (la diagonale du 3 est un peu plus ouverte : les pommes ne se touchent pas).
const DICE: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[24, 24], [50, 50], [76, 76]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]],
};

function appleEl(size: string, f: Fruit) { return h("span", { class: "pomme", "data-fruit": f.id, style: `display:block;width:${size};height:${size}`, html: IMG[f.id] }); }
function numberChoice(n: number, onclick: (el: HTMLElement) => void) {
  const b = h("button", { type: "button", class: "card", "data-n": n, "aria-label": String(n), style: "width:max(76px,calc(var(--u) * 130));height:max(76px,calc(var(--u) * 130))" },
    h("span", { class: "title", style: "font-size:max(36px,calc(var(--u) * 64))" }, String(n)));
  b.addEventListener("click", () => onclick(b));
  return b;
}
function checkButton(onclick: (el: HTMLElement) => void) {
  const b = h("button", { type: "button", class: "round ok", "aria-label": "C'est prêt", html: icon("check", "#fff", 3) });
  b.addEventListener("click", () => onclick(b));
  return b;
}
// le compteur est écrit à la craie sur une petite ardoise
const counter = (n: number) => h("div", { class: "ardoise-compteur", style: `background-image:url("${dessin("activites/ardoise")}")`, "aria-live": "polite" }, String(n));

// Panier : on touche une pomme du tas pour la mettre dans le panier, une pomme du panier pour la reprendre.
function basketBuilder(view: View, f: Fruit, opts: { target: number; withBags: boolean; onCheck: (count: number, el: HTMLElement) => void }) {
  let apples = 0, bags = 0;
  const appleSize = "max(30px,calc(var(--u) * 54))";
  // le grand panier d'osier : les pommes et les sacs s'y posent au fond, puis s'empilent par-dessus le bord
  const basket = h("div", { class: "panier-osier", style: `background-image:url("${dessin("activites/panier")}")`, "aria-label": "Panier" });
  const count = counter(0);
  const refresh = () => {
    basket.replaceChildren();
    for (let i = 0; i < bags; i++) {
      const b = h("button", { type: "button", class: "sac-btn", "aria-label": "Reprendre un sac de 10", html: sacHTML() });
      b.addEventListener("click", () => { bags--; refresh(); });
      basket.appendChild(b);
    }
    for (let i = 0; i < apples; i++) {
      const a = h("button", { type: "button", "aria-label": `Reprendre une ${f.un}`, style: `border:none;background:none;padding:0;cursor:pointer;width:${appleSize};height:${appleSize}` }, appleEl(appleSize, f));
      a.addEventListener("click", () => { apples--; refresh(); });
      basket.appendChild(a);
    }
    count.textContent = String(bags * 10 + apples);
  };
  const addApple = h("button", { type: "button", class: "card", "data-ajout": "fruit", "aria-label": `Ajouter une ${f.un}`, style: "width:max(76px,calc(var(--u) * 120));height:max(76px,calc(var(--u) * 120))" }, appleEl("80%", f));
  addApple.addEventListener("click", () => { if (bags * 10 + apples < 99) { apples++; refresh(); } });
  const pile = h("div", { class: "row" }, addApple);
  if (opts.withBags) {
    const addBag = h("button", { type: "button", class: "card", "data-ajout": "sac", "aria-label": `Ajouter un sac de 10 ${f.des}`, style: "width:max(76px,calc(var(--u) * 120));height:max(76px,calc(var(--u) * 120))", html: sacHTML() });
    addBag.addEventListener("click", () => { if (bags < 9) { bags++; refresh(); } });
    pile.appendChild(addBag);
  }
  const check = checkButton((el) => opts.onCheck(bags * 10 + apples, el));
  pile.appendChild(count);
  pile.appendChild(check);
  refresh();
  view.stage.appendChild(basket);
  view.stage.appendChild(pile);
  return { basket, add: (n: number) => { apples += n; refresh(); }, setBags: (n: number) => { bags = n; refresh(); } };
}

export const marche: ActivityModule<MarketItem> = {
  id: "marche", title: "Le marché de Basile", domain: "nombres", island: "nombres", host: "basile",
  maxLevel: 6, items: 6,
  skills: ["NUM.VOIR.4", "NUM.COMPTE.10", "NUM.COMPTE.20", "NUM.COMPLEMENT.10", "NUM.DIZAINES.LIRE", "NUM.DIZAINES.FAIRE"],
  card: `<span style="display:block;width:1em;height:1em">${POMME}</span>`, pitch: "Le marché de Basile, pour compter les fruits.",
  startLevel: () => 1,
  identity: (it) => `${it.kind}:${it.n}:${it.have ?? ""}`,
  objets: (it) => [it.fruit],

  generate(level, ctx) {
    const r = ctx.rng;
    const f = choisirFruit(ctx.objets), fruit = f.id;
    if (level <= 1) {
      const n = r.int(1, 4);
      const nc = nombreDeChoix(ctx.profile, "NUM.VOIR.4", 3);
      return { kind: "voir", n, fruit, choices: r.shuffle([n, ...near(n, 1, 5, r.next).slice(0, nc - 1)]), skill: "NUM.VOIR.4", difficulty: -1, form: "image", guess: 1 / nc, level, prompt: consigne({ kind: "voir", n }, f) };
    }
    if (level === 2) {
      const n = r.int(3, 7);
      return { kind: "donner", n, fruit, skill: "NUM.COMPTE.10", difficulty: -0.3 + (n - 3) * 0.1, form: "manipulation", guess: 0, level, prompt: consigne({ kind: "donner", n }, f) };
    }
    if (level === 3) {
      const n = r.int(8, 15);
      return { kind: "donner", n, fruit, skill: n <= 10 ? "NUM.COMPTE.10" : "NUM.COMPTE.20", difficulty: n <= 10 ? 0 : 0.3, form: "manipulation", guess: 0, level, prompt: consigne({ kind: "donner", n }, f) };
    }
    if (level === 4) {
      const have = r.int(3, 8), n = 10 - have;
      return { kind: "complement", n, have, fruit, choices: r.shuffle([n, ...near(n, 1, 9, r.next).slice(0, 2)]), skill: "NUM.COMPLEMENT.10", difficulty: 0.8, form: "image", guess: 1 / 3, level, prompt: consigne({ kind: "complement", n, have }, f) };
    }
    if (level === 5) {
      const tens = r.int(1, 5), units = r.int(0, 9), n = tens * 10 + units;
      const swap = units > 0 && units <= 6 ? units * 10 + tens : n + 10;
      // Distracteurs typiques : chiffres inversés (34 / 43), oubli des unités, erreur d'une unité.
      const wrong = r.shuffle(uniq([swap, n + (r.next() < 0.5 ? 1 : -1), tens * 10]).filter((x) => x !== n && x > 0)).slice(0, 2);
      return { kind: "dizaines", n, tens, units, fruit, choices: r.shuffle([n, ...wrong]), skill: "NUM.DIZAINES.LIRE", difficulty: 1.3, form: "image", guess: 1 / 3, level, prompt: consigne({ kind: "dizaines", n }, f) };
    }
    const n = r.int(2, 6) * 10 + r.int(1, 9);
    return { kind: "preparer", n, fruit, skill: "NUM.DIZAINES.FAIRE", difficulty: 1.7, form: "manipulation", guess: 0, level, prompt: consigne({ kind: "preparer", n }, f) };
  },

  render(item, view) {
    const big = "max(44px,calc(var(--u) * 80))";
    const f = fruitDe(item);
    if (item.kind === "voir") {
      // les fruits au fond de la corbeille ronde, rangés comme sur un dé
      const board = h("div", { class: "corbeille", style: `background-image:url("${dessin("activites/corbeille")}")` });
      const fond = fondCorbeille();
      for (const [x, y] of DICE[item.n]) {
        const a = appleEl(big, f);
        a.style.position = "absolute";
        a.style.left = `calc(${pc(fond.cx + ((x - 50) / 50) * fond.dx)} - ${big} / 2)`;
        a.style.top = `calc(${pc(fond.cy + ((y - 50) / 50) * fond.dy)} - ${big} / 2)`;
        board.appendChild(a);
      }
      view.stage.appendChild(board);
      const row = h("div", { class: "choices" });
      for (const c of item.choices!) row.appendChild(numberChoice(c, (el) => view.answer(c === item.n, el)));
      view.stage.appendChild(row);
      return;
    }
    if (item.kind === "complement" || item.kind === "dizaines") {
      if (item.kind === "complement") {
        // la cagette à dix places : une pomme par trou, les trous vides se voient (et brillent à l'indice)
        const e = ELEMENTS["activites/cagette-10"];
        const frame = h("div", { class: "cagette", style: `background-image:url("${dessin("activites/cagette-10")}")`, "aria-label": `Cagette de 10 places, ${fruits(item.have!, f)}` });
        for (let i = 0; i < 10; i++) {
          const [x, y] = e.points?.[`c${i}`] ?? [0.1 + (i % 5) * 0.2, i < 5 ? 0.33 : 0.67];
          const cell = h("div", { class: "cell", style: `left:${pc(x)};top:${pc(y)}` });
          if (i < item.have!) cell.appendChild(appleEl("100%", f));
          frame.appendChild(cell);
        }
        view.stage.appendChild(frame);
      } else {
        // les sacs de dix et les pommes, posés dans le grand panier
        const board = h("div", { class: "panier-osier", style: `background-image:url("${dessin("activites/panier")}")` });
        for (let i = 0; i < item.tens!; i++) board.appendChild(h("span", { class: "sac-pose", html: sacHTML() }));
        for (let i = 0; i < item.units!; i++) board.appendChild(appleEl("max(30px,calc(var(--u) * 54))", f));
        view.stage.appendChild(board);
      }
      const row = h("div", { class: "choices" });
      for (const c of item.choices!) row.appendChild(numberChoice(c, (el) => view.answer(c === item.n, el)));
      view.stage.appendChild(row);
      return;
    }
    view.stage.appendChild(h("div", { class: "title", style: "font-size:max(30px,calc(var(--u) * 56))", "aria-hidden": "true" }, String(item.n)));
    basketBuilder(view, f, { target: item.n, withBags: item.kind === "preparer", onCheck: (count, el) => view.answer(count === item.n, el) });
  },

  hint(item, step, view) {
    if (step === 1) return item.prompt;
    const f = fruitDe(item);
    if (item.kind === "voir") {
      if (step === 2) return `Compte les ${f.des} avec ton doigt, une par une.`;
      const right = view.stage.querySelector<HTMLElement>(`[data-n="${item.n}"]`);
      if (step === 4 && right) glow(right);
      return step === 3 ? `Regarde : c'est comme sur un dé. Il y a ${item.n === 1 ? `une seule ${f.un}` : fruits(item.n, f)}.` : `C'est ${item.n}. Touche le nombre qui brille.`;
    }
    if (item.kind === "complement") {
      if (step === 2) return "Compte les trous vides de la cagette.";
      if (step === 3) { view.stage.querySelectorAll<HTMLElement>(".cell").forEach((c) => { if (!c.firstChild) glow(c); }); return "Les trous qui brillent sont vides. Compte-les."; }
      const right = view.stage.querySelector<HTMLElement>(`[data-n="${item.n}"]`);
      if (right) glow(right);
      return `${item.have} et ${item.n}, ça fait 10. Touche ${item.n}.`;
    }
    if (item.kind === "dizaines") {
      if (step === 2) return `Compte les sacs de dix : dix, vingt, trente… puis ajoute les ${f.des}.`;
      if (step === 3) return `Il y a ${item.tens} sac${item.tens! > 1 ? "s" : ""}, donc ${item.tens! * 10}. ${item.units ? `Puis ${fruits(item.units, f)}.` : `Et ${f.pas} en plus.`}`;
      const right = view.stage.querySelector<HTMLElement>(`[data-n="${item.n}"]`);
      if (right) glow(right);
      return `En tout, ça fait ${item.n}.`;
    }
    if (item.kind === "preparer") {
      const t = Math.floor(item.n / 10), u = item.n % 10;
      if (step === 2) return `${item.n}, c'est ${t} sacs de dix et ${fruits(u, f)}.`;
      if (step === 3) return `Mets d'abord ${t} sacs, puis ${fruits(u, f)}.`;
      return `${t} sacs et ${fruits(u, f)}, puis touche la coche.`;
    }
    if (step === 2) return `Compte à voix haute en ajoutant les ${f.des} une par une.`;
    if (step === 3) return `Arrête-toi quand tu arrives à ${item.n}.`;
    const check = view.stage.querySelector<HTMLElement>(".round.ok");
    if (check) glow(check);
    return `Quand il y a ${fruits(item.n, f)}, touche la coche.`;
  },

  sticker(summary) {
    const reason = summary.firstTry >= summary.items - 1 ? "Celle-ci, c'est pour avoir compté avec soin." : "Celle-ci, c'est parce que tu as continué à compter jusqu'au bout.";
    return { kind: "pomme", reason, svg: appleStickerSVG() };
  },

  success(item) {
    const f = fruitDe(item);
    if (item.kind === "complement") return `Oui ! ${item.have} et ${item.n}, ça fait 10.`;
    if (item.kind === "voir") return item.n === 1 ? `Oui, une ${f.un} !` : `Oui, ${fruits(item.n, f)} !`;
    return `Oui, ${fruits(item.n, f)} !`;
  },

  tip(item) {
    if (item.kind === "voir") return "laissez-le répondre vite, sans compter : on cherche à « voir » les petites quantités.";
    if (item.kind === "complement") return `s'il compte sur ses doigts, c'est très bien : demandez-lui ensuite « ${item.have} et combien font 10 ? ».`;
    if (item.kind === "dizaines" || item.kind === "preparer") return "faites-le compter les sacs de dix à voix haute : dix, vingt, trente…";
    return "encouragez-le à compter à voix haute en touchant chaque fruit.";
  },
};

// Toutes les phrases que l'activité peut dire (pour la voix naturelle), pour chaque fruit et chaque nombre.
export function voiceLines(): { fam: string; text: string }[] {
  const seen = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string) => { if (text && !seen.has(text)) { seen.add(text); out.push({ fam: `marche:${fam}`, text }); } };
  const view = { stage: { querySelector: () => null, querySelectorAll: () => [] } } as unknown as View;
  const items: Omit<MarketItem, "fruit">[] = [];
  const base = { skill: "", difficulty: 0, form: "image", guess: 0, level: 1, prompt: "" } as const;
  for (let n = 1; n <= 4; n++) items.push({ ...base, kind: "voir", n });
  for (let n = 3; n <= 15; n++) items.push({ ...base, kind: "donner", n });
  for (let have = 3; have <= 8; have++) items.push({ ...base, kind: "complement", n: 10 - have, have });
  for (let tens = 1; tens <= 5; tens++) for (let units = 0; units <= 9; units++) items.push({ ...base, kind: "dizaines", n: tens * 10 + units, tens, units });
  for (let n = 21; n <= 69; n++) if (n % 10) items.push({ ...base, kind: "preparer", n });
  for (const f of FRUITS) for (const it of items) {
    const x = { ...it, fruit: f.id, prompt: consigne(it, f) } as MarketItem;
    add("consigne", x.prompt);
    for (const step of [2, 3, 4]) add("indice", marche.hint(x, step, view));
    add("reussite", marche.success!(x));
  }
  return out;
}

function uniq(a: number[]) { return Array.from(new Set(a)); }
function near(n: number, lo: number, hi: number, rnd: () => number) {
  const c = [n - 1, n + 1, n + 2, n - 2].filter((x) => x >= lo && x <= hi && x !== n);
  return c.sort(() => rnd() - 0.5).slice(0, 3);
}

// la gommette du marché : la pomme de l'imagier, comme les autres gommettes à image
export const appleStickerSVG = () => emojiStickerSVG("🍎", "#DCE9FB");
