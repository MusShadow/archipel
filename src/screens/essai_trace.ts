// Essai du tracé (livraison 6, lot 1) : page cachée (adresse …/v2/#essai-trace), à faire sur l'iPad avec l'enfant avant
// les activités de tracé. Six lettres et quatre chiffres, au doigt, en paysage puis en portrait. La page montre ce que
// la correction en pense (part de chaque trait couverte, sens, ordre, et pourquoi un tracé fini n'est pas réussi) et
// garde les tracés en mémoire, le temps de la page seulement : rien n'est enregistré ni envoyé. « Copier les tracés »
// donne un texte à coller dans la conversation (avec l'essai en cours, sans le fermer), pour régler les tolérances sur
// de vrais tracés d'enfant ; les traits effacés (trop loin) ou annulés (une paume remplacée par le doigt) y sont aussi.
import { sfx } from "../services";
import { cursiveSurPlanche } from "../cursive";
import { primD } from "../drawings";
import { echantillon, glyphe, HORS_MAX, NEED_FERME, noter, POINT, PRECISION_MIN, raison, raisonCursive, RAYONS, reussi, reussiCursive, ROND_CURSIF, SUIVI_MIN, SURPLUS_MAX, TOUCHER, TROU, type Glyphe, type NoteTrace } from "../traces";
import { h } from "../ui";
import { PAUME, PlancheTrace, SEUIL_LOIN } from "./planche";

export const estEssaiTrace = () => typeof location !== "undefined" && location.hash === "#essai-trace";
export const CARACTERES_ESSAI = ["L", "E", "A", "M", "O", "S", "1", "2", "5", "8"];
/** Quelques lettres cursives (D26) : la boucle (e, l, t), un rond (a), un pont (n), deux boucles et un jambage (f). */
export const CURSIVES_ESSAI = ["e", "l", "t", "a", "n", "f"];
const TOUS_ESSAI = [...CARACTERES_ESSAI, ...CURSIVES_ESSAI];
const resoudre = (c: string): Glyphe => glyphe(c) ?? cursiveSurPlanche(c)!;
// le bouton d'une lettre cursive montre son modèle, en petit
function miniCursive(g: Glyphe): string {
  return `<svg viewBox="8 8 84 84" width="40" height="40" aria-hidden="true" style="display:block">${g.prims.map((p) => (p.t === "dot" ? `<circle cx="${p.x}" cy="${p.y}" r="3" fill="currentColor"/>` : `<path d="${primD(p)}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`)).join("")}</svg>`;
}
export const TOLERANCES = [7, 9, 11];
const NEED = 0.75;
type Orientation = "paysage" | "portrait";

interface Essai {
  g: string; o: Orientation; tol: number; ok: boolean; enCours?: boolean; ms: number; debut: number;
  /** cursive : la tolérance vraiment employée (celle du caractère, mise à l'échelle par le bouton choisi) */
  cursive?: boolean; tolEff?: number;
  ordre: number[]; rappel: number[]; trou: number[]; suivi: number[]; precision: number; surplus: number; hors: number; sens: number[];
  /** p : x, y (unités du repère, arrondies) et temps (ms) à la suite, un point tous les 1,5 au moins */
  traits: { p: number[]; i: { type: string; w: number; h: number; pr: number; pri: boolean }; loin?: boolean; annule?: boolean }[];
}
const orientation = (): Orientation => (typeof innerWidth === "number" && innerWidth < innerHeight ? "portrait" : "paysage");
const pct = (x: number) => `${Math.round(x * 100)} %`;
const r2 = (x: number) => Math.round(x * 100) / 100;
const sensMot = (s: number) => (s > 0.4 ? "dans le bon sens" : s < -0.4 ? "à l'envers" : "sens incertain");
/** Les points d'un trait pour le texte copié : un tous les 1,5 au moins (plus le dernier), arrondis, avec leur temps. */
function compacter(pts: [number, number][], t: number[]): number[] {
  const out: number[] = [];
  let last: [number, number] | null = null;
  pts.forEach((q, k) => {
    const fin = k === pts.length - 1;
    if (last && !fin && Math.hypot(q[0] - last[0], q[1] - last[1]) < 1.5) return;
    out.push(Math.round(q[0]), Math.round(q[1]), Math.round(t[k] ?? 0));
    last = q;
  });
  return out;
}

export function pageEssaiTrace(): HTMLElement {
  const t0 = Date.now();
  const essais: Essai[] = [];
  let tol = 9, index = 0, debut = Date.now(), courant: Glyphe = resoudre(TOUS_ESSAI[0]);
  // la cursive a sa propre tolérance (plus serrée pour une petite lettre) ; le bouton la fait varier dans le même rapport
  const tolEff = () => (courant.cursive && courant.tol ? Math.round(courant.tol * (tol / 9) * 10) / 10 : tol);
  let oDebut: Orientation = orientation();
  // des essais (ou des traits) que le texte copié ne contient pas encore
  let nonCopie = false, quitter = false;

  const planche = new PlancheTrace({ label: "La lettre ou le chiffre à tracer au doigt" });
  planche.tol = tol; planche.need = NEED; planche.actif = true;
  const choix = h("div", { class: "et-choix", role: "group", "aria-label": "Lettre ou chiffre" });
  const boutons = TOUS_ESSAI.map((c, i) => {
    const g = resoudre(c);
    const b = h("button", { type: "button", class: `et-car${g.cursive ? " et-cursive" : ""}`, "data-car": c, "aria-pressed": "false", ...(g.cursive ? { "aria-label": `${c} en cursive` } : {}) },
      g.cursive ? h("span", { html: miniCursive(g) }) : h("span", null, c), h("small", { class: "et-marques" }, ""));
    b.addEventListener("click", () => { sfx.tap(); garder(false); aller(i); });
    choix.appendChild(b);
    return b;
  });
  const tolerances = h("div", { class: "et-tol", role: "group", "aria-label": "Tolérance" }, h("span", null, "Tolérance"),
    ...TOLERANCES.map((v) => {
      const b = h("button", { type: "button", "data-tol": String(v), "aria-pressed": String(v === tol) }, String(v));
      // l'essai en cours est gardé (avec sa tolérance) avant de changer
      b.addEventListener("click", () => { garder(false); tol = v; tolerances.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); recommencer(); });
      return b;
    }));
  const resultat = h("div", { class: "et-resultat", "aria-live": "polite" }, "");
  const montrer = h("button", { type: "button", class: "et-btn" }, "Montrer") as HTMLButtonElement;
  const effacer = h("button", { type: "button", class: "et-btn" }, "Effacer");
  const suivant = h("button", { type: "button", class: "et-btn et-principal" }, "Suivant");
  montrer.addEventListener("click", async () => { sfx.tap(); montrer.disabled = true; await planche.demo(); montrer.disabled = false; });
  effacer.addEventListener("click", () => { sfx.tap(); garder(false); recommencer(); });
  suivant.addEventListener("click", () => { sfx.tap(); garder(false); aller((index + 1) % TOUS_ESSAI.length); });
  const texte = h("textarea", { class: "et-texte", readonly: "", "aria-label": "Les tracés, en texte", hidden: "" }) as HTMLTextAreaElement;
  const copier = h("button", { type: "button", class: "et-btn et-copier" }, "Copier les tracés");
  copier.addEventListener("click", async () => {
    // l'essai en cours part avec les autres, sans être fermé : l'enfant peut le finir
    const json = exporter();
    const n = JSON.parse(json).essais.length as number;
    texte.hidden = false; texte.value = json;
    nonCopie = false; quitter = false;
    try { await navigator.clipboard.writeText(json); copier.textContent = `Copié (${n} essai${n > 1 ? "s" : ""})`; }
    catch { texte.focus(); texte.select(); copier.textContent = "Sélectionnez le texte ci-dessous et copiez-le"; }
  });
  const compte = h("p", { class: "et-compte" }, "");
  const retour = h("a", { class: "et-retour", href: "./" }, "Revenir à l'appli");
  retour.addEventListener("click", (e) => {
    if (!nonCopie || quitter) return;
    // la page ne garde rien : on prévient une fois avant de perdre les essais
    e.preventDefault(); quitter = true;
    resultat.textContent = "Des essais ne sont pas copiés : ils seront perdus en quittant. Touchez « Copier les tracés », ou « Revenir à l'appli » encore une fois pour quitter.";
  });

  // Un essai = un caractère, du premier trait jusqu'à « Effacer », « Suivant », un autre caractère, une autre tolérance ou la
  // réussite. Une planche sans trait n'est pas un essai.
  let garde = false;
  function instantane(ok: boolean): Essai {
    const n = noter(courant, planche.encre.map((t) => t.pts), tolEff(), NEED);
    return {
      g: courant.id, o: oDebut, tol, ok, ...(courant.cursive ? { cursive: true, tolEff: tolEff() } : {}), ms: Date.now() - debut, debut: debut - t0, ordre: planche.ordre.slice(),
      rappel: n.rappel.map(r2), trou: n.trou.map((x) => Math.round(x)), suivi: n.suivi.map(r2), precision: r2(n.precision), surplus: r2(n.surplus), hors: Math.round(n.hors), sens: n.sens.map(r2),
      traits: planche.tous.map(({ trait, loin, annule }) => ({
        p: compacter(trait.pts, trait.t),
        i: { type: trait.info.type, w: trait.info.largeur, h: trait.info.hauteur, pr: trait.info.pression, pri: trait.info.primaire },
        ...(loin ? { loin: true } : {}), ...(annule ? { annule: true } : {}),
      })),
    };
  }
  function garder(ok: boolean) {
    if (garde || !planche.tous.length) return;
    garde = true;
    essais.push(instantane(ok));
    nonCopie = true;
    marquer();
  }
  function marquer() {
    boutons.forEach((b, i) => {
      const c = TOUS_ESSAI[i];
      const fait = (o: string) => essais.some((e) => e.g === c && e.o === o && e.ok);
      (b.querySelector(".et-marques") as HTMLElement).textContent = `${fait("paysage") ? "▭✓" : ""}${fait("portrait") ? " ▯✓" : ""}`;
    });
    compte.textContent = `${essais.length} essai${essais.length > 1 ? "s" : ""} gardé${essais.length > 1 ? "s" : ""} (dans cette page seulement).`;
  }
  function aller(i: number) {
    index = i; courant = resoudre(TOUS_ESSAI[i]);
    boutons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    recommencer();
  }
  function recommencer() {
    garde = false; debut = Date.now();
    planche.tol = tolEff();
    planche.montrer(courant, "fort");
    planche.actif = true;
    resultat.textContent = courant.cursive
      ? `Tracer « ${courant.id} » en cursive : ${courant.prims.length} trait${courant.prims.length > 1 ? "s" : ""}, en partant du point vert ; le sens et l'ordre comptent (tolérance ${String(tolEff()).replace(".", ",")}).`
      : `Tracer « ${courant.id} » : ${courant.prims.length} trait${courant.prims.length > 1 ? "s" : ""}, en partant du point vert.`;
  }
  planche.onDebut = () => { if (!planche.tous.length) { oDebut = orientation(); debut = Date.now(); } nonCopie = true; quitter = false; };
  // un trait assez couvert mais pas fait : pourquoi
  const pourquoi = (n: NoteTrace, i: number) => {
    if (planche.faits[i] || n.rappel[i] < (echantillon(courant.prims[i]).ferme ? NEED_FERME : NEED)) return "";
    if (n.suivi[i] < SUIVI_MIN) return " (pas suivi d'un seul trait)";
    return " (un morceau oublié)";
  };
  planche.onTrait = (ev) => {
    if (ev.loin) { sfx.soft(); resultat.textContent = "Trait trop loin du modèle : il s'efface."; return; }
    const n = ev.note!;
    const lignes = courant.prims.map((_, i) => `Trait ${i + 1} : couvert ${pct(n.rappel[i])}${planche.faits[i] ? ", fait" : pourquoi(n, i)}, ${sensMot(n.sens[i])}`);
    lignes.push(`Encre sur le modèle : ${pct(n.precision)}`);
    if (ev.nouveaux.length) sfx.hop();
    const encre = planche.encre.map((t) => t.pts);
    const ok = courant.cursive ? reussiCursive(n, courant, encre, planche.tolEff) : reussi(n);
    if (ev.fini && ok) {
      sfx.success();
      lignes.unshift(`Réussi en ${Math.round((Date.now() - debut) / 100) / 10} s (ordre des traits : ${planche.ordre.map((i) => i + 1).join(", ")}).`);
      planche.desactiver();
      garder(true);
    } else if (ev.fini) {
      const r = courant.cursive ? raisonCursive(n, courant, encre, planche.tolEff) : raison(n);
      lignes.unshift(r === "envers"
        ? "Tous les traits sont faits, mais un trait est fait à l'envers : en cursive, le sens compte. « Effacer » pour recommencer."
        : r === "rond"
        ? "Tous les traits sont faits, mais un rond tourne dans l'autre sens (en cursive, les ronds tournent vers la gauche) : « Effacer » pour recommencer."
        : r === "ordre"
        ? "Tous les traits sont faits, mais un point, une barre ou un accent est venu avant la fin du mot (en cursive, ils viennent après le mot entier) : « Effacer » pour recommencer."
        : r === "gribouillis"
        ? `Tous les traits sont faits, mais un trait d'encre est plus de ${String(SURPLUS_MAX).replace(".", ",")} fois plus long que ce qu'il couvre (gribouillis) : « Effacer » pour recommencer.`
        : r === "en-trop"
        ? `Tous les traits sont faits, mais un trait d'encre sort du modèle sur ${Math.round(n.hors)} unités (plus de ${HORS_MAX}) : « Effacer » pour recommencer.`
        : `Tous les traits sont faits, mais moins de ${pct(PRECISION_MIN)} de l'encre est sur le modèle : « Effacer » pour recommencer.`);
    }
    resultat.textContent = lignes.join(" · ");
  };
  function exporter(): string {
    const ecran = typeof screen !== "undefined" ? [screen.width, screen.height] : [0, 0];
    const tous = !garde && planche.tous.length ? [...essais, { ...instantane(false), enCours: true }] : essais;
    return JSON.stringify({ v: 2, quand: new Date(t0).toISOString().slice(0, 16), ecran, dpr: typeof devicePixelRatio === "number" ? devicePixelRatio : 1,
      fenetre: [innerWidth, innerHeight], ua: typeof navigator !== "undefined" ? navigator.userAgent : "",
      // les réglages de la correction : rayons en part de la tolérance de chaque essai, longueurs en unités du repère
      reglages: { need: NEED, needFerme: NEED_FERME, rayons: RAYONS, toucher: TOUCHER, point: POINT, trou: TROU, suivi: SUIVI_MIN, surplus: SURPLUS_MAX, hors: HORS_MAX, precision: PRECISION_MIN, loin: SEUIL_LOIN, paume: PAUME, rond: ROND_CURSIF },
      essais: tous });
  }

  const page = h("div", { class: "et-page screen", "data-essai-trace": "1" },
    h("header", { class: "et-tete" },
      h("h1", null, "Essai du tracé"),
      h("p", null, "Avec l'enfant, sur l'iPad : il trace chaque lettre et chaque chiffre au doigt, puis les lettres cursives, en paysage puis en portrait. Rien n'est enregistré ni envoyé : à la fin, touchez « Copier les tracés » et collez le texte dans la conversation. En quittant la page, les essais sont perdus."),
      retour),
    h("div", { class: "et-gauche" }, choix, tolerances, h("div", { class: "et-actions" }, montrer, effacer, suivant)),
    h("div", { class: "et-centre" }, planche.el),
    h("div", { class: "et-droite" }, resultat, compte, copier, texte));
  aller(0);
  marquer();
  // pour le retour arrière (src/main.ts) : des essais ne sont pas copiés
  (page as HTMLElement & { essaisNonCopies?: () => boolean }).essaisNonCopies = () => nonCopie;
  return page;
}

export const ESSAI_TRACE_CSS = `
.et-page{position:fixed;inset:0;overflow:auto;background:var(--creme,#FFF7EA);color:var(--encre,#273043);font:16px/1.4 Inter,system-ui,sans-serif;
  display:grid;gap:14px;padding:max(12px,env(safe-area-inset-top)) 16px 16px;box-sizing:border-box;
  grid-template-columns:minmax(170px,230px) minmax(0,1fr) minmax(170px,250px);grid-template-rows:auto minmax(0,1fr);
  grid-template-areas:"tete tete tete" "gauche centre droite"}
.et-tete{grid-area:tete;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px}
.et-tete h1{font:700 26px/1.1 "Baloo 2",system-ui,sans-serif;margin:0}
.et-tete p{margin:0;flex:1 1 420px;max-width:70ch;color:#4A4F5C}
.et-retour{color:#0D5A60;font-weight:600;display:inline-flex;align-items:center;min-height:48px;padding:0 12px;border-radius:12px;border:2px solid #CFE3E4;background:#fff;text-decoration:none}
.et-retour:focus-visible{outline:3px solid #273043;outline-offset:2px}
.et-gauche{grid-area:gauche;display:flex;flex-direction:column;gap:12px;min-width:0}
.et-centre{grid-area:centre;display:flex;align-items:flex-start;justify-content:center;min-width:0;min-height:0}
.et-centre .planche{width:min(100%,calc(100dvh - 120px));max-height:calc(100dvh - 120px)}
.et-droite{grid-area:droite;display:flex;flex-direction:column;gap:10px;min-width:0}
.et-choix{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.et-car{min-height:58px;border-radius:14px;border:2px solid #E2D5BF;background:#fff;color:inherit;font:700 26px/1 Andika,system-ui,sans-serif;display:grid;place-items:center;padding:4px 0;cursor:pointer}
.et-car small{font:600 11px/1 Inter,system-ui,sans-serif;color:#2E7D4F;min-height:11px}
.et-cursive span{display:grid;place-items:center}
.et-car[aria-pressed=true]{border-color:#12737B;box-shadow:0 0 0 3px rgba(18,115,123,.25)}
.et-tol{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.et-tol span{flex-basis:100%;color:#4A4F5C}
.et-tol button{min-width:48px;min-height:48px;border-radius:12px;border:2px solid #E2D5BF;background:#fff;font:600 16px Inter,system-ui,sans-serif;color:inherit}
.et-tol button[aria-pressed=true]{border-color:#12737B;background:#E3F4F5}
.et-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.et-actions .et-principal{grid-column:1/-1}
.et-btn{min-height:52px;border-radius:14px;border:2px solid #E2D5BF;background:#fff;color:inherit;font:600 16px/1.1 Inter,system-ui,sans-serif;padding:6px 10px;cursor:pointer}
.et-principal,.et-copier{background:#12737B;border-color:#12737B;color:#fff}
.et-resultat{background:#fff;border:2px solid #E2D5BF;border-radius:14px;padding:10px 12px;min-height:90px;font-size:15px}
.et-compte{margin:0;color:#4A4F5C;font-size:14px}
.et-texte{width:100%;box-sizing:border-box;min-height:120px;font:12px/1.3 ui-monospace,monospace;border-radius:10px;border:2px solid #E2D5BF;padding:6px}
.et-btn:focus-visible,.et-car:focus-visible,.et-tol button:focus-visible{outline:3px solid #273043;outline-offset:2px}
@media (orientation:portrait){
  .et-page{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto auto;align-content:start;grid-template-areas:"tete" "gauche" "centre" "droite"}
  .et-centre{min-height:auto}
  .et-choix{grid-template-columns:repeat(10,1fr)}
  .et-actions{grid-template-columns:1fr 1fr 1fr}
  .et-actions .et-principal{grid-column:auto}
  .et-tol span{flex-basis:auto;margin-right:4px}
  .et-centre .planche{width:min(100%,calc(100dvh - 430px));max-height:none}
}
`;
