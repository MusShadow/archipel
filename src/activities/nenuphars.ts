// Île des Nombres — « Les nénuphars » : la grenouille saute sur la ligne des nombres de 0 à 10.
// Repérer un nombre, trouver celui qui manque, avancer, reculer, puis sauter de 2 en 2 (depuis le 0, le 1 ou le 2 au début, puis, quand
// l'enfant est à l'aise, depuis n'importe quel nombre, et enfin en reculant : livraison 6, lot 7).
// Livraison 2 : étang, nénuphars et grenouille redessinés dans l'atelier (l'appli écrit les nombres par-dessus).
import { image, imgHTML, srcDe } from "../design/dessins";
import type { ActivityModule, Ctx, Item, View } from "../host";
import { sfx } from "../services";
import { glow, h, sleep } from "../ui";

type Kind = "repere" | "manque" | "plus" | "moins" | "bonds";
interface PadItem extends Item { kind: Kind; start: number; steps: number; stride: number; target: number; hidden?: number; choices: number[] }

const MAX = 10;
const bonds = (n: number) => `${n} bond${n > 1 ? "s" : ""}`;
/** Les sauts de 2 en 2 possibles, de deux à quatre bonds : le départ, le nombre de bonds, et le sens (2 ou -2). */
export const DEUX_EN_DEUX: { start: number; steps: number; stride: 2 | -2 }[] = [2, -2].flatMap((stride) =>
  Array.from({ length: MAX + 1 }, (_, start) => start).flatMap((start) => [2, 3, 4].map((steps) => ({ start, steps, stride: stride as 2 | -2 })))
    .filter((b) => b.start + b.stride * b.steps >= 0 && b.start + b.stride * b.steps <= MAX));
/** Où en est l'enfant dans les sauts de 2 en 2 : il en a fait assez, et le moteur pense qu'il réussirait à peu près une fois sur deux un
 *  saut de cette difficulté (1,3 depuis le 0 ; 2 en reculant). D'après la simulation, un enfant qui réussit sept fois sur dix part
 *  d'ailleurs vers son douzième saut ; celui qui n'en réussit que quatre sur dix reste aux sauts du début. */
const DUR = { zero: 1.3, ailleurs: 1.6, arriere: 2 };
const aLAise = (ctx: Ctx, n: number, d: number) => { const s = ctx.profile.skills["NUM.LIGNE.BONDS"]; return !!s && s.n >= n && s.theta >= d; };
const phraseBonds = (b: { start: number; steps: number; stride: number }) => `La grenouille ${b.stride > 0 ? "saute" : "recule"} de 2 en 2, en partant du ${b.start}. Où arrive-t-elle après ${bonds(b.steps)} ?`;
/** L'aide 2 : le début de la suite, jamais l'arrivée. */
const debutBonds = (b: { start: number; steps: number; stride: number }) => `De 2 en 2 : ${Array.from({ length: Math.min(3, b.steps) }, (_, i) => b.start + i * b.stride).join(", ")}…`;
const suiteBonds = (b: { start: number; steps: number; stride: number }) => `Oui ! ${Array.from({ length: b.steps + 1 }, (_, i) => b.start + b.stride * i).join(", ")} : la grenouille arrive sur le ${b.start + b.stride * b.steps}.`;

export const nenuphars: ActivityModule<PadItem> = {
  id: "nenuphars", title: "Les nénuphars", domain: "nombres", island: "nombres", host: "basile",
  maxLevel: 5, items: 6,
  skills: ["NUM.LIGNE.REPERE", "NUM.LIGNE.ORDRE", "NUM.LIGNE.PLUS", "NUM.LIGNE.MOINS", "NUM.LIGNE.BONDS"],
  card: `<span style="display:block;width:1.15em;height:1em">${imgHTML("activites/grenouille-assise", "", "display:block;width:100%;height:100%;object-fit:contain")}</span>`, pitch: "Les nénuphars, pour faire sauter la grenouille sur les nombres.",
  startLevel: () => 1,
  identity: (it) => `${it.kind}:${it.start}:${it.steps}:${it.stride}:${it.target}`,
  sorte: (it) => it.kind,

  generate(level, ctx) {
    const r = ctx.rng;
    const kind: Kind = level <= 1 ? "repere" : level === 2 ? (r.next() < 0.6 ? "manque" : "repere")
      : level === 3 ? "plus" : level === 4 ? (r.next() < 0.6 ? "moins" : "plus") : (r.next() < 0.6 ? "bonds" : "moins");
    if (kind === "repere") {
      const target = r.int(1, MAX);
      let start = r.int(0, MAX); if (start === target) start = 0;
      return { kind, start, steps: 0, stride: 1, target, choices: [], skill: "NUM.LIGNE.REPERE", difficulty: target > 5 ? -0.2 : -0.5, form: "image", guess: 1 / 11, level, prompt: `Fais sauter la grenouille sur le ${target}.` };
    }
    if (kind === "manque") {
      const hidden = r.int(1, MAX - 1);
      const near = r.shuffle([hidden - 1, hidden + 1, hidden + 2, hidden - 2].filter((x) => x >= 0 && x <= MAX)).slice(0, 2);
      return { kind, start: 0, steps: 0, stride: 1, target: hidden, hidden, choices: r.shuffle([hidden, ...near]), skill: "NUM.LIGNE.ORDRE", difficulty: 0.1, form: "symbole", guess: 1 / 3, level, prompt: "Un nombre se cache sous le point d'interrogation. Lequel ?" };
    }
    if (kind === "plus") {
      const steps = r.int(1, level >= 4 ? 4 : 3), start = r.int(0, MAX - steps);
      return { kind, start, steps, stride: 1, target: start + steps, choices: [], skill: "NUM.LIGNE.PLUS", difficulty: 0.4 + 0.1 * steps, form: "image", guess: 1 / 11, level, prompt: `La grenouille est sur le ${start}. Elle fait ${bonds(steps)} en avant. Touche le nénuphar où elle arrive.` };
    }
    if (kind === "moins") {
      const steps = r.int(1, 3), start = r.int(steps + 1, MAX);
      return { kind, start, steps, stride: 1, target: start - steps, choices: [], skill: "NUM.LIGNE.MOINS", difficulty: 0.7 + 0.1 * steps, form: "image", guess: 1 / 11, level, prompt: `La grenouille est sur le ${start}. Elle fait ${bonds(steps)} en arrière. Touche le nénuphar où elle arrive.` };
    }
    const arriere = aLAise(ctx, 10, DUR.arriere) && r.next() < 0.4, loin = arriere || (aLAise(ctx, 4, DUR.zero) && r.next() < 0.7);
    const b = r.pick(DEUX_EN_DEUX.filter((x) => (arriere ? x.stride < 0 : x.stride > 0 && (loin ? x.start > 2 : x.start <= 2))));
    return { kind, ...b, target: b.start + b.stride * b.steps, choices: [], skill: "NUM.LIGNE.BONDS", difficulty: arriere ? DUR.arriere : b.start === 0 ? DUR.zero : DUR.ailleurs, form: "image", guess: 1 / 11, level, prompt: phraseBonds(b) };
  },

  render(item, view) {
    const pond = h("div", { class: "pond etang" });
    // paysage : une rangée de onze nénuphars ; portrait : deux rangées (0 à 5, puis 6 à 10), pour garder de grandes cibles
    const fond = image("activites/nenuphars-etang"), fondHaut = image("activites/nenuphars-etang-haut");
    if (fond) pond.style.setProperty("--etang", `url("${srcDe(fond)}")`);
    if (fondHaut) pond.style.setProperty("--etang-haut", `url("${srcDe(fondHaut)}")`);
    const pads: HTMLElement[] = [];
    for (let n = 0; n <= MAX; n++) {
      const hiddenHere = item.hidden === n;
      const pad = h("button", { type: "button", class: "pad", "data-n": n, "aria-label": hiddenHere ? "Nombre caché" : String(n), html: `${imgHTML(`activites/nenuphar-${n % 3}`, "pad-img")}<span class="padnum">${hiddenHere ? "?" : n}</span>` });
      if (item.kind === "manque") (pad as HTMLButtonElement).disabled = true;
      pads.push(pad);
      pond.appendChild(pad);
    }
    const frog = h("div", { class: "frog", html: `${imgHTML("activites/grenouille-assise", "gr-assise")}${imgHTML("activites/grenouille-saut", "gr-saut")}` });
    pond.appendChild(frog);
    view.stage.appendChild(pond);
    let at = item.start, busy = false;
    const place = (n: number) => {
      const p = pads[n];
      frog.style.transform = `translate(${p.offsetLeft + p.offsetWidth / 2 - frog.offsetWidth / 2}px, ${p.offsetTop + p.offsetHeight * 0.45 - frog.offsetHeight}px)`;
    };
    requestAnimationFrame(() => { place(at); frog.classList.add("ready"); });
    // L'iPad tourne : on replace la grenouille ; l'écouteur se retire quand l'exercice a disparu.
    const onResize = () => { if (!pond.isConnected) { window.removeEventListener("resize", onResize); return; } place(at); };
    window.addEventListener("resize", onResize);
    const hopTo = async (n: number) => {
      const dir = n > at ? 1 : -1;
      const stride = item.kind === "bonds" && (n - at) % 2 === 0 ? 2 : 1;
      while (at !== n) {
        at += dir * Math.min(stride, Math.abs(n - at));
        place(at); sfx.hop();
        frog.classList.remove("hop"); void frog.offsetWidth; frog.classList.add("hop");
        await sleep(item.kind === "repere" ? 120 : 260);
      }
    };
    if (item.kind === "manque") {
      const row = h("div", { class: "choices" });
      for (const c of item.choices) {
        const b = h("button", { type: "button", class: "card numcard", "data-c": c, "aria-label": String(c) }, h("span", { class: "title" }, String(c)));
        b.addEventListener("click", () => view.answer(c === item.target, b, c === item.target ? undefined : `${c} ? Regarde le nombre juste avant le point d'interrogation.`));
        row.appendChild(b);
      }
      view.stage.appendChild(row);
      return;
    }
    pads.forEach((pad, n) => pad.addEventListener("click", async () => {
      if (busy || n === at) return;
      busy = true;
      const from = at;
      await hopTo(n);
      const ok = n === item.target;
      view.answer(ok, pad, ok ? undefined : `La grenouille est sur le ${n}. On cherchait un autre nénuphar.`);
      if (!ok) { await sleep(700); at = from; place(at); }
      busy = false;
    }));
  },

  hint(item, step, view) {
    const pad = (n: number) => view.stage.querySelector<HTMLElement>(`.pad[data-n="${n}"]`);
    if (step === 1) return item.prompt;
    if (item.kind === "repere") {
      if (step === 2) return `Cherche le ${item.target} : compte depuis le 0, en montrant chaque nénuphar.`;
      if (step === 3) { const p = pad(item.target - 1); if (p) glow(p); return `Le ${item.target}, c'est juste après le ${item.target - 1}.`; }
      const p = pad(item.target); if (p) glow(p); return `C'est le nénuphar qui brille.`;
    }
    if (item.kind === "manque") {
      const hi = item.hidden!;
      if (step === 2) return `Lis les nombres juste avant et juste après : ${hi - 1}… ? … ${hi + 1}.`;
      if (step === 3) return `Qu'est-ce qui vient après ${hi - 1} ?`;
      const c = view.stage.querySelector<HTMLElement>(`[data-c="${item.target}"]`); if (c) glow(c);
      return `C'est ${item.target}.`;
    }
    const path: number[] = [];
    const dir = item.kind === "moins" ? -1 : 1;
    for (let i = 1; i <= item.steps; i++) path.push(item.start + dir * i * item.stride);
    if (step === 2) return item.kind === "bonds" ? debutBonds(item) : `Compte les bonds avec ton doigt : ${Array.from({ length: item.steps }, (_, i) => ["un", "deux", "trois", "quatre"][i]).join(", ")}.`;
    if (step === 3) { path.slice(0, -1).forEach((n) => { const p = pad(n); if (p) glow(p); }); return "Les nénuphars qui brillent sont les premiers bonds. Encore un !"; }
    const p = pad(item.target); if (p) glow(p);
    return `La grenouille arrive sur le ${item.target}.`;
  },

  success(item) {
    if (item.kind === "repere") return `Oui, le ${item.target} !`;
    if (item.kind === "manque") return `Oui, c'est ${item.target} !`;
    if (item.kind === "plus") return `Oui ! ${item.start} et encore ${bonds(item.steps)}, ça fait ${item.target}.`;
    if (item.kind === "moins") return `Oui ! ${item.start}, puis ${bonds(item.steps)} en arrière : ${item.target}.`;
    return suiteBonds(item);
  },

  sticker(summary) {
    const reason = summary.firstTry >= summary.items - 1 ? "Celle-ci, c'est pour tous les sauts bien comptés." : "Celle-ci, c'est parce que tu as recompté jusqu'à trouver.";
    return { kind: "grenouille", reason, svg: frogStickerSVG() };
  },

  tip(item) {
    if (item.kind === "repere") return "demandez-lui de compter à voix haute en montrant chaque nénuphar.";
    if (item.kind === "manque") return "récitez ensemble la suite des nombres jusqu'au point d'interrogation.";
    if (item.kind === "bonds") return item.stride < 0 ? "reculez de 2 en 2 en chuchotant le nombre sauté : 10, (9), 8, (7), 6…" : "comptez de 2 en 2 en chuchotant le nombre sauté : 0, (1), 2, (3), 4…";
    return "comptez les bonds sur vos doigts, sans recompter depuis le début : « 3… 4, 5 ».";
  },
};

// Toutes les phrases des sauts de 2 en 2 (pour la voix naturelle) : le hasard des séances simulées n'en verrait qu'une partie.
export const voiceLines = (): { fam: string; text: string }[] => DEUX_EN_DEUX.flatMap((b) => [
  { fam: "nenuphars:consigne", text: phraseBonds(b) }, { fam: "nenuphars:indice", text: debutBonds(b) }, { fam: "nenuphars:reussite", text: suiteBonds(b) },
  { fam: "nenuphars:indice", text: `La grenouille arrive sur le ${b.start + b.stride * b.steps}.` },
]);

// Gommette de la grenouille, dans la matière de l'atelier (livraison 2).
export const frogStickerSVG = () => imgHTML("gommettes/grenouille", "gommette", "display:block;width:100%;height:100%;object-fit:contain");
