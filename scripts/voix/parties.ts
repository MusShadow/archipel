// Des parties au hasard, avec le vrai hôte des activités : chaque phrase que Plume dit doit être enregistrée.
// L'inventaire (inventaire.ts) demande les aides sur un écran presque intact ; ici, un enfant imaginaire joue pour de bon : il touche au
// hasard, se trompe, demande de l'aide au milieu d'un coloriage, suit ce qui brille, recommence. Les phrases qui dépendent de l'état de
// l'écran (« Il ne reste que la bande de droite… ») ne sortent que comme cela.
// (Le tracé au doigt n'est pas simulé : ses phrases sont toutes dans PHRASES_TRACE, src/activities/trace_commun.ts.)
// Usage : bun scripts/voix/parties.ts [drapeau marche …]   PARTIES=3 GESTES=70 GRAINE=1 SORTIE=/tmp/manque.json
//         → les phrases sans enregistrement, et comment on y arrive ; code 1 s'il y en a.
// Sans nom d'activité : toutes, l'une après l'autre, chacune dans son propre programme (l'écran simulé garde tout en
// mémoire) ; environ 25 minutes avec PARTIES=14 GESTES=140.
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const seulement = process.argv.slice(2).flatMap((x) => x.split(",")).filter(Boolean);
if (!seulement.length) {
  const src = readFileSync(join(import.meta.dir, "../../src/activities/index.ts"), "utf8");
  const ids = src.match(/export const ACTIVITIES[^=]*= \[([^\]]+)\]/)![1].split(",").map((x) => x.trim()).filter(Boolean);
  const muettes: string[] = [];
  for (const id of ids) if (Bun.spawnSync([process.execPath, import.meta.path, id], { env: { ...process.env, SORTIE: process.env.SORTIE ? `${process.env.SORTIE}.${id}` : "" }, stdout: "inherit", stderr: "inherit" }).exitCode) muettes.push(id);
  console.log(muettes.length ? `\nDes phrases sans enregistrement : ${muettes.join(", ")}` : `\n${ids.length} activités : toutes les phrases dites sont enregistrées`);
  process.exit(muettes.length ? 1 : 0);
}
GlobalRegistrator.register({ url: "https://archipel.local/", width: 1180, height: 820 });
const vraiTimeout = globalThis.setTimeout.bind(globalThis);
const VITE = 400; // le temps passe quatre cents fois plus vite
(globalThis as any).setTimeout = (fn: any, ms = 0, ...a: any[]) => vraiTimeout(fn, Math.max(0, Number(ms) || 0) / VITE, ...a);
(globalThis as any).requestAnimationFrame = (fn: any) => vraiTimeout(() => fn(performance.now()), 1);
(window as any).setTimeout = (globalThis as any).setTimeout;
(window as any).requestAnimationFrame = (globalThis as any).requestAnimationFrame;
(Element.prototype as any).animate = () => { const a: any = { finished: Promise.resolve(), cancel() {}, play() {}, pause() {}, finish() {}, addEventListener(t: string, f: () => void) { if (t === "finish") vraiTimeout(f, 1); }, set onfinish(f: () => void) { vraiTimeout(f, 1); } }; return a; };
const pause = (ms: number) => new Promise<void>((r) => vraiTimeout(r, ms));
const pannes = new Map<string, number>();
const panne = (e: unknown) => { const m = String((e as Error)?.stack ?? e).split("\n").slice(0, 3).join(" ← ").slice(0, 260); pannes.set(m, (pannes.get(m) ?? 0) + 1); };
process.on("unhandledRejection", panne);
window.addEventListener("error", (e: any) => { panne(e.error ?? e.message); e.preventDefault?.(); });

const racine = join(import.meta.dir, "../..");
const { speech } = await import("../../src/services");
const { app, createProfile } = await import("../../src/app");
const { ACTIVITIES } = await import("../../src/activities");
const { makeRng } = await import("../../src/core");
const { FLAGS } = await import("../../src/flags");
const { SENTINEL_NAME, planText } = await import("../../src/voix");
const { activityScreen, isAvailable } = await import("../../src/host");
const { aMusique, bouts } = await import("../../src/musique");
const { activiteOuverte, niveauMax } = await import("../../src/parcours");

const dir = join(racine, "public/voix"), index = JSON.parse(readFileSync(join(dir, readdirSync(dir).find((f) => /^index-.*\.json$/.test(f))!), "utf8"));
const N = (cle: string, sinon: number) => Number(process.env[cle] ?? sinon);
const r = makeRng(N("GRAINE", 20261229));

let ici = ""; const dites = new Set<string>(), manque = new Map<string, { ou: string; fois: number }>();
const verifier = (texte: string) => {
  if (aMusique(texte)) { for (const b of bouts(texte)) if (b.texte) verifier(b.texte); return; }
  dites.add(texte);
  if (planText(texte, index, SENTINEL_NAME)) return;
  const m = manque.get(texte); if (m) m.fois++; else manque.set(texte, { ou: ici, fois: 1 });
};
(speech as any).say = (t: string) => { if (t) verifier(t); return pause(0); };
(speech as any).stop = () => {};

// Un enfant qui commence, un qui sait déjà des choses, un petit de « Premiers pas ».
const enfants = [[0, 50, ""], [11, 50, ""], [26, 50, ""], [0, 40, "premiers"]].map(([k, mois, parcours], i) => {
  const p = createProfile({ name: SENTINEL_NAME, ageMonths: mois as number, color: "#FFC145", readingK: k as number, countTo: 20, flags: (i % 3) as 0 | 1 | 2 });
  if (parcours) (p as any).parcours = parcours; else (p as any).parcours = "explorateur";
  if (i) for (const f of FLAGS) p.flags[f.code] ??= { seen: 2, ok: 1, last: 1 };
  return p;
});

const TOUCHABLES = "button,[role=button],[data-t],[data-i],[data-b],[data-c],[data-n],[data-bin],[data-place],[data-piece],[data-lieu],[data-zone],.tile,.slot,.cell,.pad,.swatch,.card";
const toucher = (el: Element) => {
  for (const [t, C] of [["pointerdown", PointerEvent], ["pointerup", PointerEvent], ["click", MouseEvent]] as const) {
    try { el.dispatchEvent(new (C as any)(t, { bubbles: true, cancelable: true, clientX: 10, clientY: 10, pointerId: 1, button: 0 })); } catch (e) { panne(e); }
  }
};
async function partie(mod: (typeof ACTIVITIES)[number], p: any, niveau: number, gestes: number, scenes: boolean) {
  ici = `${mod.id}, niveau ${niveau}, la scène du début`; app.data.profiles = [p]; app.data.activeId = p.id; p.stairs[mod.id] = { level: niveau, up: 0, down: 0 }; if (p.vus) delete p.vus[mod.id];
  let fini = false; (globalThis as any).__archipelTest = { graine: r.int(1, 1e9), scenes, onItem: (it: any) => { ici = `${mod.id}, niveau ${it.level} : ${it.prompt}`; } };
  const { el, cleanup } = activityScreen(mod as any, () => { fini = true; });
  document.body.replaceChildren(el); await pause(3);
  for (let g = 0; g < gestes && !fini; g++) {
    const ouverte = el.querySelector(".overlay"), stage = el.querySelector(".stage")!;
    if (ouverte) { const b = Array.from(ouverte.querySelectorAll("button")); if (b.length) toucher(b[b.length - 1]); await pause(1); continue; }
    const x = r.next(), brille = Array.from(stage.querySelectorAll(".glow,.brille,.me-brille,[data-brille]"));
    if (x < 0.2) toucher(el.querySelector(".indice")!);
    else if (x < 0.22) toucher(el.querySelector('[aria-label="Réécouter la consigne"]')!);
    else if (x < 0.225) toucher(el.querySelector('[aria-label="Retour à la carte"]')!);
    else if (brille.length && x < 0.6) toucher(r.pick(brille));
    else { const l = Array.from(stage.querySelectorAll(TOUCHABLES)); if (l.length) toucher(r.pick(l)); }
    await pause(r.next() < 0.15 ? 6 : 1);
  }
  cleanup();
}

const t0 = Date.now(), PARTIES = N("PARTIES", 3), GESTES = N("GESTES", 70);
for (const mod of ACTIVITIES.filter((m) => seulement.includes(m.id))) {
  const avant = manque.size, d0 = dites.size;
  for (const p of enfants) {
    if (!activiteOuverte(mod.id, p) || !isAvailable(mod as any, p)) continue;
    for (let niveau = 1; niveau <= niveauMax(mod as any, p); niveau++) for (let k = 0; k < PARTIES; k++) { try { await partie(mod, p, niveau, GESTES, k === 0); } catch (e) { panne(e); } }
  }
  console.error(`${mod.id} : ${dites.size - d0} phrases nouvelles, ${manque.size - avant} sans enregistrement (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
for (const [t, m] of [...manque].sort((a, b) => a[1].ou.localeCompare(b[1].ou))) console.log(`${t}\n    ${m.fois} fois ; ${m.ou}`);
if (pannes.size) { console.log("\nErreurs pendant les parties :"); for (const [t, n] of [...pannes].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${n} × ${t}`); }
console.log(`\n${dites.size} phrases différentes dites, ${manque.size} sans enregistrement`);
if (process.env.SORTIE) writeFileSync(process.env.SORTIE, JSON.stringify([...manque].map(([texte, m]) => ({ texte, ...m })), null, 1));
process.exit(manque.size ? 1 : 0);
