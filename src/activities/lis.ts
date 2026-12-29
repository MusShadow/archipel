// Île des Mots — « Lis et trouve » : lire un mot, deux mots, puis une petite phrase, et montrer l'image qui va avec.
// Seuls les mots déchiffrables avec les sons connus sont proposés ; les petits mots-outils sont soulignés.
// Lot F (retours de l'essai : « les mots et les phrases se répètent beaucoup ») : près de 100 mots ; des phrases de
// quatre sortes (« la moto est sur le lit », « … est sous le lit », « le rat est dans la cabane », « deux motos ») ;
// et les mots que l'enfant n'a pas vus depuis le plus longtemps passent d'abord, d'une séance à l'autre (ctx.objets).
import { decodable, knownSet } from "../content";
import type { Rng } from "../core";
import type { ActivityModule, Ctx, Item } from "../host";
import { READ_WORDS, avecArticle, emoji, pluriel, sightHTML, wordHTML, type ReadWord } from "../lexique";
import { glow, h } from "../ui";
import { emojiStickerSVG } from "./chants";

type Kind = "mot" | "groupe" | "sur" | "sous" | "dans" | "nombre";
type Mode = "one" | "pair" | "stack" | "dans" | "n2" | "n3";
interface Scene { a: ReadWord; b?: ReadWord; mode: Mode }
interface LisItem extends Item { kind: Kind; words: (ReadWord | string)[]; plain: string; target: string; choices: string[]; scenes: Record<string, Scene>; vus: string[] }

const BY = Object.fromEntries(READ_WORDS.map((w) => [w.w, w]));
function readable(known: Set<string>) {
  const ok = READ_WORDS.filter((w) => decodable(w.gp, known));
  return ok.length >= 4 ? ok : READ_WORDS.slice(0, 6);
}
const sceneId = (s: Scene) => (s.mode === "one" ? s.a.w : s.mode === "pair" ? `${s.a.w}+${s.b!.w}` : s.mode === "stack" ? `${s.a.w}/${s.b!.w}`
  : s.mode === "dans" ? `${s.a.w}@${s.b!.w}` : `${s.mode === "n2" ? 2 : 3}×${s.a.w}`);
// Le mot et son article : « l' » se colle au mot (« l'avion »), les autres articles sont des mots à part.
const withArt = (r: ReadWord): (ReadWord | string)[] => (r.art ? [r.art, r] : [r]);
const plainOf = (words: (ReadWord | string)[]) => words.map((x) => (typeof x === "string" ? x : x.w)).join(" ").replace(/\bl' /g, "l'");
/** Un mot à montrer : au hasard parmi le tiers du choix que l'enfant n'a pas lu depuis le plus longtemps (ctx.objets :
 *  les mots lus, notés dès qu'ils sont montrés, gardés d'une séance à l'autre ; un mot qu'il vient de lire ne revient
 *  donc pas tout de suite). */
function pickFresh(pool: ReadWord[], ctx: Ctx, avoid: ReadWord[] = []): ReadWord {
  const libres = pool.filter((w) => !avoid.includes(w));
  const c = ctx.rng.shuffle(libres.length ? libres : pool);
  const vus = ctx.objets;
  if (vus) c.sort((a, b) => (vus[a.w] ?? 0) - (vus[b.w] ?? 0)); // tri stable : à égalité, l'ordre du hasard
  return c[Math.floor(ctx.rng.next() * Math.min(c.length, Math.max(2, Math.ceil(c.length / 3))))];
}

function make(kind: Kind, level: number, ctx: Ctx): LisItem {
  const r = ctx.rng;
  const pool = readable(ctx.known);
  const scenes: Record<string, Scene> = {};
  const add = (s: Scene) => { scenes[sceneId(s)] = s; return sceneId(s); };
  const fin = (words: (ReadWord | string)[], target: string, skill: string, difficulty: number, prompt: string): LisItem => {
    // les mots qu'il a lus (ceux de la bonne image) : retenus pour les prochaines séances ; pas ceux des autres images
    const t = scenes[target];
    const vus = [t.a.w, ...(t.b ? [t.b.w] : [])];
    return { kind, words, plain: plainOf(words), target, choices: r.shuffle(Object.keys(scenes)), scenes, vus, skill, difficulty, form: "symbole", guess: 1 / 3, level, prompt };
  };
  if (kind === "mot") {
    const a = pickFresh(pool, ctx);
    // Au niveau 2, les autres images ont un mot qui commence pareil : il faut lire jusqu'au bout.
    const similar = pool.filter((w) => w !== a && w.gp[0] === a.gp[0] && w.pic !== a.pic);
    const rest = pool.filter((w) => w !== a && !similar.includes(w) && w.pic !== a.pic);
    // dans chaque groupe, d'abord les mots qu'il n'a pas lus depuis longtemps (les images changent aussi) ; mais les
    // mots qui commencent pareil passent toujours d'abord au niveau 2 (la mémoire ne rend pas le niveau plus facile)
    const vus = ctx.objets;
    const parVus = (xs: ReadWord[]) => (vus ? xs.sort((x, y) => (vus[x.w] ?? 0) - (vus[y.w] ?? 0)) : xs);
    const order = level >= 2 ? parVus(r.shuffle(similar)).concat(parVus(r.shuffle(rest))) : parVus(r.shuffle(rest)).concat(parVus(r.shuffle(similar)));
    const dis = order.slice(0, 2);
    const target = add({ a, mode: "one" });
    dis.forEach((d) => add({ a: d, mode: "one" }));
    return fin([a], target, "LECT.MOT.LIRE", level >= 2 ? 1.6 : 1.4, "Lis ce mot dans ta tête ou tout haut, puis touche la bonne image.");
  }
  if (kind === "nombre") {
    const comptables = pool.filter((w) => !w.sansPluriel);
    const a = pickFresh(comptables.length >= 3 ? comptables : pool, ctx);
    const b = pickFresh(comptables.length >= 3 ? comptables : pool, ctx, [a]);
    const n = r.next() < 0.5 ? 2 : 3;
    const target = add({ a, mode: n === 2 ? "n2" : "n3" });
    add({ a, mode: n === 2 ? "n3" : "n2" });
    add({ a: b, mode: n === 2 ? "n2" : "n3" });
    return fin([n === 2 ? "deux" : "trois", pluriel(a)], target, "LECT.GROUPE.LIRE", 1.7, "Lis, puis touche la bonne image.");
  }
  // Les personnes (papa, maman, papi, mamie, le bébé) ne vont ni sur, ni sous, ni dans quelque chose (pas de piano
  // posé sur papa, ni de bébé dans un tiroir) : seulement dans « papa et maman » (et « deux bébés »).
  const choses = pool.filter((w) => !w.personne);
  const sujets = kind === "groupe" || choses.length < 3 ? pool : choses;
  const a = pickFresh(sujets, ctx);
  const b = pickFresh(sujets, ctx, [a]);
  const c = pickFresh(sujets, ctx, [a, b]);
  if (kind === "groupe") {
    const target = add({ a, b, mode: "pair" });
    add({ a, b: c, mode: "pair" });
    add({ a: c, b, mode: "pair" });
    return fin([...withArt(a), "et", ...withArt(b)], target, "LECT.GROUPE.LIRE", 1.6, "Lis, puis touche l'image qui montre les deux.");
  }
  if (kind === "dans") {
    // « le rat est dans la cabane » : la cabane, le tiroir, la voiture… (des contenants qu'il sait lire)
    const conts = pool.filter((w) => w.contenant && w !== a);
    if (conts.length) {
      const y = pickFresh(conts, ctx, [a]);
      const y2 = conts.filter((w) => w !== y);
      const target = add({ a, b: y, mode: "dans" });
      add({ a, b: y, mode: "stack" }); // sur, pas dans
      if (y2.length) add({ a, b: r.pick(y2), mode: "dans" }); else add({ a: y, b: a, mode: "stack" });
      return fin([...withArt(a), "est", "dans", ...withArt(y)], target, "LECT.PHRASE.LIRE", 2.1, "Lis la phrase, puis touche la bonne image.");
    }
    kind = "sur";
  }
  if (kind === "sous") {
    // « la moto est sous le lit » : le lit en haut, la moto en dessous
    const target = add({ a: b, b: a, mode: "stack" });
    add({ a, b, mode: "stack" }); // sur, pas sous
    add({ a: c, b: a, mode: "stack" }); // sous autre chose
    return fin([...withArt(a), "est", "sous", ...withArt(b)], target, "LECT.PHRASE.LIRE", 2.1, "Lis la phrase, puis touche la bonne image.");
  }
  const target = add({ a, b, mode: "stack" });
  add({ a: b, b: a, mode: "stack" });
  add({ a: c, b, mode: "stack" });
  return { ...fin([...withArt(a), "est", "sur", ...withArt(b)], target, "LECT.PHRASE.LIRE", 2, "Lis la phrase, puis touche la bonne image."), kind: "sur" };
}

// Les petits mots qui vont avec le nom qui suit : la ligne ne se coupe jamais entre eux (« la | carte »).
const DEVANT = new Set(["le", "la", "l'", "deux", "trois"]);
function textHTML(item: LisItem, colored: boolean) {
  // La ligne est une rangée souple (un mot par case) : l'article et son nom vont dans la même case (« l' » sans espace).
  const out: string[] = [];
  item.words.forEach((x, i) => {
    const html = typeof x === "string" ? sightHTML(x) : wordHTML(x, colored);
    const avant = item.words[i - 1];
    if (typeof x !== "string" && typeof avant === "string" && DEVANT.has(avant)) out[out.length - 1] = `<span class="w">${out[out.length - 1]}${avant === "l'" ? "" : " "}${html}</span>`;
    else out.push(html);
  });
  return out.join(" ");
}
function sceneHTML(s: Scene) {
  if (s.mode === "one") return emoji(s.a.pic);
  if (s.mode === "pair") return `<span class="pair">${emoji(s.a.pic)}${emoji(s.b!.pic)}</span>`;
  if (s.mode === "dans") return `<span class="dans">${emoji(s.b!.pic)}<span class="dedans">${emoji(s.a.pic, ".46em")}</span></span>`;
  if (s.mode === "n2" || s.mode === "n3") return `<span class="nombre">${emoji(s.a.pic, s.mode === "n2" ? ".58em" : ".5em").repeat(s.mode === "n2" ? 2 : 3)}</span>`;
  return `<span class="stack">${emoji(s.a.pic, ".72em")}${emoji(s.b!.pic)}</span>`;
}
/** Ce qu'on entend quand la voix lit les petits mots soulignés (« l' » se dit avec son mot). */
const ditOutil = (w: string) => w !== "l'";

export const lis: ActivityModule<LisItem> = {
  id: "lis", title: "Lis et trouve", domain: "lecture", island: "mots", host: "mona",
  maxLevel: 4, items: 6,
  skills: ["LECT.MOT.LIRE", "LECT.GROUPE.LIRE", "LECT.PHRASE.LIRE"],
  card: emoji("📖"), pitch: "Lis et trouve, pour lire des mots et des petites phrases.",
  available: (p) => READ_WORDS.filter((w) => decodable(w.gp, knownSet(p.knownK))).length >= 4,
  lockedReason: "Lis et trouve s'ouvrira quand tu connaîtras quelques sons de plus.",
  startLevel: () => 1,
  identity: (it) => it.plain,
  sorte: (it) => it.kind,
  // les mots lus : retenus d'une séance à l'autre (ctx.objets), pour lire d'abord ceux qu'il n'a pas lus depuis longtemps
  objets: (it) => it.vus,

  generate(level, ctx) {
    const x = ctx.rng.next();
    // niveau 4 : des phrases de quatre sortes (sur, sous, dans, deux ou trois), et des « … et … »
    const kind: Kind = level <= 2 ? "mot" : level === 3 ? (x < 0.6 ? "groupe" : x < 0.8 ? "nombre" : "mot")
      : x < 0.25 ? "sur" : x < 0.45 ? "sous" : x < 0.65 ? "dans" : x < 0.82 ? "nombre" : "groupe";
    return make(kind, level, ctx);
  },

  render(item, view) {
    view.stage.appendChild(h("div", { class: "panel" }, h("div", { class: "word reading readline", "aria-label": item.plain, html: textHTML(item, false) })));
    const row = h("div", { class: "choices" });
    for (const id of item.choices) {
      const b = h("button", { type: "button", class: "card pickcard", "data-t": id, "aria-label": "Une image", html: sceneHTML(item.scenes[id]) });
      b.addEventListener("click", () => view.answer(id === item.target, b, id === item.target ? undefined : "Regarde bien l'image, et relis doucement."));
      row.appendChild(b);
    }
    view.stage.appendChild(row);
  },

  hint(item, step, view) {
    const line = view.stage.querySelector<HTMLElement>(".readline");
    if (line) line.innerHTML = textHTML(item, true);
    const first = item.words.find((x): x is ReadWord => typeof x !== "string")!;
    if (step === 1) return item.kind === "mot" ? "Lis chaque morceau de couleur, puis colle-les ensemble." : "Lis les mots un par un. Les mots soulignés, ce sont des petits mots qu'on connaît par cœur.";
    if (step === 2) {
      if (item.kind === "mot") return `Ça commence par : « ${first.syl[0]} ».`;
      const sight = item.words.filter((x): x is string => typeof x === "string" && ditOutil(x));
      return sight.length ? `Les petits mots soulignés se lisent : ${sight.join(", ")}.` : `Ça commence par : « ${first.syl[0]} ».`;
    }
    if (step === 3) return `Ça se lit : ${item.plain}.`;
    const right = view.stage.querySelector<HTMLElement>(`[data-t="${item.target}"]`); if (right) glow(right);
    return "C'est l'image qui brille.";
  },

  success(item) {
    const p = item.plain;
    return `Oui ! ${p.charAt(0).toUpperCase()}${p.slice(1)}.`;
  },

  sticker(summary) {
    const last = summary.last as LisItem | null;
    const a = last ? last.scenes[last.target]?.a : BY.lama;
    const phrase = last && last.kind !== "mot" && last.kind !== "groupe" && last.kind !== "nombre";
    const reason = phrase ? "Celle-ci, c'est pour les phrases que tu as lues." : "Celle-ci, c'est pour les mots que tu as lus tout seul.";
    return { kind: "livre", ref: a?.pic ?? "📖", reason, svg: emojiStickerSVG(a?.pic ?? "📖", "#FFE0D3") };
  },

  tip(item) {
    if (item.kind === "mot") return "laissez-le lire seul, même lentement ; les lettres grises ne se prononcent pas.";
    return "les mots soulignés en pointillés sont des mots-outils (le, la, l', et, est, sur, sous, dans, deux, trois) : on les apprend par cœur.";
  },
};

/** Toutes les phrases que Plume peut dire dans « Lis et trouve », pour la voix naturelle (scripts/voix/inventaire.ts).
 *  La voix recolle des morceaux (« la moto » | « est sous le lit ») : il suffit que chaque mot passe une fois devant
 *  (le sujet), une fois derrière chaque petit mot (« et le lit », « est sur le lit », « est sous le lit », « est dans
 *  la cabane »), et une fois compté (« deux motos », « trois motos »). */
export function voiceLines(): { fam: string; text: string }[] {
  const seen = new Set<string>(), out: { fam: string; text: string }[] = [];
  const add = (fam: string, text: string) => { if (!seen.has(text)) { seen.add(text); out.push({ fam: `lis:${fam}`, text }); } };
  const dit = (p: string) => { add("indice", `Ça se lit : ${p}.`); add("reussite", `Oui ! ${p.charAt(0).toUpperCase()}${p.slice(1)}.`); };
  const W = READ_WORDS, n = W.length;
  // les personnes ne vont ni sur, ni sous, ni dans quelque chose : seulement « papa et maman »
  const X = W.filter((w) => !w.personne), m = X.length;
  W.forEach((a, i) => {
    const b = W[(i + 1) % n];
    const A = avecArticle(a), B = avecArticle(b);
    dit(a.w); add("indice", `Ça commence par : « ${a.syl[0]} ».`);
    dit(`${A} et ${B}`); dit(`${B} et ${A}`);
    if (!a.sansPluriel) { dit(`deux ${pluriel(a).w}`); dit(`trois ${pluriel(a).w}`); }
  });
  X.forEach((a, i) => {
    const b = X[(i + 1) % m], c = X[(i + 7) % m];
    const A = avecArticle(a), B = avecArticle(b), C = avecArticle(c);
    dit(`${A} est sur ${B}`); dit(`${B} est sur ${A}`);
    dit(`${A} est sous ${C}`); dit(`${C} est sous ${A}`);
  });
  X.filter((w) => w.contenant).forEach((y, i) => dit(`${avecArticle(X[(i * 5 + 3) % m])} est dans ${avecArticle(y)}`));
  // les petits mots soulignés de l'indice 2, pour chaque suite possible d'articles (« l' » se dit avec son mot)
  const arts = ["le", "la", ""];
  const liste = (xs: string[]) => add("indice", `Les petits mots soulignés se lisent : ${xs.filter(Boolean).join(", ")}.`);
  for (const x of arts) for (const y of arts) {
    liste([x, "et", y]);
    for (const prep of ["sur", "sous", "dans"]) liste([x, "est", prep, y]);
  }
  liste(["deux"]); liste(["trois"]);
  return out;
}
