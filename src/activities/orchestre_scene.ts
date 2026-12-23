// Ce que l'enfant voit dans l'orchestre de Kiki (livraison 6, lot 5) : le kiosque et son rideau, les instruments, les boîtes
// à musique, et deux scènes : la parade (les instruments nouveaux, à écouter avant qu'on en parle) et le concert (à la fin
// d'une partie, « Frère Jacques » avec les instruments que l'enfant fait entrer).
//
// Le rideau cache l'instrument qui joue : l'oreille travaille seule. Quand l'enfant l'a reconnu, le rideau s'ouvre. Des notes
// montent tant que l'instrument de la scène joue (pas quand un autre se fait entendre, dans une boîte à musique ou après une
// erreur) ; avec « Réduire les animations », elles restent posées.
import { calque, imgHTML } from "../design/dessins";
import { mouvementReduit } from "../design/marionnette";
import type { ScenePartie } from "../host";
import { imageImagier } from "../imagier";
import { imgImagier } from "../lexique";
import { joue } from "../musique";
import { INSTRUMENT, PARTIES, QUALITES, sonDe, type Instrument, type Qualite } from "../orchestre";
import { Concert, musique, sfx, speech } from "../services";
import { h, icon } from "../ui";
import { Maj, recouverte } from "./corps_scene";

const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** L'image d'un instrument : un dessin de l'atelier (orchestre/…), ou une image de l'imagier. */
export function instrumentHTML(id: string, cls = ""): string {
  const x = INSTRUMENT[id];
  if (x.image.startsWith("orchestre/")) return imgHTML(x.image, cls);
  const im = imageImagier(x.image);
  return im ? imgImagier(im.fichier).replace("<img ", `<img class="${cls}" `) : "";
}

// ---------- Le kiosque ----------
export interface Kiosque {
  el: HTMLElement;
  /** le rideau s'ouvre sur cet instrument (celui qu'on vient de reconnaître) */
  ouvrir: (id?: string) => Promise<void>;
}
/** Les notes montent quand un son qui vient de lui joue ; `el` parti, le kiosque n'écoute plus. */
function suivreLaMusique(el: HTMLElement, sien: (son: string) => boolean) {
  const lacher = musique.quandJoue((id) => { if (el.isConnected) el.classList.toggle("or-joue", id !== null && sien(id)); else if (el.dataset.pose) lacher(); });
  requestAnimationFrame(() => { el.dataset.pose = "1"; });
}
/** Ses sons à lui : sa petite phrase, et ceux qu'on compare (grave, aigu, fort…). */
const deLui = (id: string) => (son: string) => son === id || (Object.keys(QUALITES) as Qualite[]).some((q) => son === sonDe(id, q));
const NOTES = [1, 2, 3].map((k) => imgHTML(`orchestre/note-${k}`, `or-note or-note-${k}`)).join("");
/** Le kiosque de Kiki : le fond, la scène, le rideau (s'il est fermé), le toit devant. */
export function kiosque(o: { instrument?: string; ferme?: boolean; label: string; /** toucher le kiosque : réécouter */ toucher?: () => void; /** les sons qui viennent de lui (sinon : ceux de son instrument) */ sien?: (son: string) => boolean }): Kiosque {
  const place = h("div", { class: "or-place", html: o.instrument ? instrumentHTML(o.instrument) : "" });
  const el = h("div", { class: `or-kiosque${o.ferme ? " or-ferme" : ""}`, role: "img", "aria-label": o.label },
    h("div", { class: "or-fond", html: calque("orchestre/kiosque-fond") }), place,
    h("div", { class: "or-rideau or-rideau-g", html: imgHTML("orchestre/rideau") }), h("div", { class: "or-rideau or-rideau-d", html: imgHTML("orchestre/rideau") }),
    h("div", { class: "or-devant", html: calque("orchestre/kiosque-devant") }), h("div", { class: "or-notes", "aria-hidden": "true", html: NOTES }));
  suivreLaMusique(el, o.sien ?? deLui(o.instrument ?? ""));
  const toucher = o.toucher;
  if (toucher) {
    el.setAttribute("role", "button"); el.tabIndex = 0; el.classList.add("or-touche"); el.dataset.reecouter = "";
    el.addEventListener("click", () => { sfx.tap(); toucher(); });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toucher(); } });
  }
  return {
    el,
    async ouvrir(id) {
      if (id) place.innerHTML = instrumentHTML(id);
      el.classList.remove("or-ferme");
      await attendre(mouvementReduit() ? 0 : 620);
    },
  };
}

// ---------- La parade : les instruments nouveaux ----------
export const PARADE = {
  texte: "Voici de nouveaux instruments ! Touche chaque instrument, pour l'écouter.",
  un: "Voici un nouvel instrument ! Touche-le, pour l'écouter.", // le dernier d'un rang vient seul
  encore: "Touche un instrument que tu n'as pas encore écouté.",
  fin: "Tu les as tous écoutés. Maintenant, à toi de jouer !",
  finUn: "Maintenant, à toi de jouer !",
};
/** Ce qu'on dit d'un instrument la première fois. L'enfant l'a touché pour l'entendre : son nom, son son tout de suite, puis comment
 *  on en joue. Touché encore, son nom et son son. */
export const presentation = (x: Instrument, encore = false): string => `${Maj(x.nom)}. ${joue(x.id)}${encore ? "" : ` ${x.fiche}`}`;
const boutonFini = (label: string, action: () => void) => { const b = h("button", { type: "button", class: "round ok es-suite", "aria-label": label, html: icon("check", "#fff", 3) }); b.addEventListener("click", action); return b; };
type Dire = (t: string) => Promise<void>;
/** Le temps sans geste avant que la scène continue d'elle-même ; `consigne` : en plus, le temps d'entendre la consigne. */
export const REPOS = { consigne: 5000, parade: 7000, concert: 11000, fin: 45000, rencontre: 16000 };
/** Un son coupé après ce temps a quand même été entendu. */
const ENTENDU = 900;
/** Trois instruments sur la scène, que l'enfant n'a encore jamais rencontrés : il touche chacun pour l'écouter. Un instrument est
 *  écouté (son point vert, et l'appli s'en souvient) quand son son a joué ; si l'oreille, Plume ou la fenêtre « Revenir à la
 *  carte ? » lui a coupé la parole avant, il reste à écouter, et la scène y revient. */
export function parade(dire: Dire, liste: readonly Instrument[], entendu: (id: string) => void): ScenePartie {
  let finir: () => void = () => {}, fini = false, minuteur: ReturnType<typeof setTimeout> | undefined, tour = 0;
  /** celui qu'on présente, et s'il n'a pas encore fini de jouer */
  let actuel: string | null = null, vaJouer = false, son: { id: string; debut: number } | null = null, coupee = false;
  const vus = new Set<string>(), boutons = new Map<string, HTMLElement>();
  const el = h("div", { class: "or-kiosque or-parade", role: "group", "aria-label": "Des instruments sur la scène du kiosque" },
    h("div", { class: "or-fond", html: calque("orchestre/kiosque-fond") }));
  const ecoute = (id: string) => { if (vus.has(id)) return; vus.add(id); boutons.get(id)!.classList.add("or-vu"); entendu(id); };
  const lacher = musique.quandJoue((id, entier) => {
    if (id !== null) { son = { id, debut: Date.now() }; return; }
    const s = son; son = null;
    if (!s || !boutons.has(s.id) || fini || !el.isConnected) return;
    if (entier || Date.now() - s.debut >= ENTENDU) ecoute(s.id);
    if (s.id === actuel) vaJouer = false;
  });
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; clearTimeout(minuteur); lacher(); r(); } }; });
  // (quelqu'un parle, l'oreille redit la consigne, ou la fenêtre est ouverte : la scène attend encore)
  const armer = (ms = REPOS.parade) => { clearTimeout(minuteur); minuteur = setTimeout(() => { if (fini || !el.isConnected) return; if (speech.parle || recouverte(el)) { armer(Math.min(ms, 2500)); return; } void suivant(); }, ms); };
  /** Plume dit cette phrase de la scène ; vrai si elle l'a dite jusqu'au bout (rien d'autre n'a pris la parole). */
  async function parler(t: string): Promise<boolean> {
    const moi = ++tour;
    clearTimeout(minuteur); coupee = false;
    await dire(t);
    if (moi !== tour || fini || !el.isConnected) return false; // l'enfant en a touché un autre, ou il est parti
    if (!speech.parle && !recouverte(el)) return true;
    boutons.forEach((c) => c.classList.remove("or-actif")); actuel = null; coupee = true; armer(); return false;
  }
  async function presenter(x: Instrument) {
    // il vient de le toucher : son nom se dit, son son arrive ; le toucher encore ne le fait pas recommencer
    if (fini || (x.id === actuel && vaJouer)) return;
    const b = boutons.get(x.id)!, encore = vus.has(x.id);
    actuel = x.id; vaJouer = true;
    boutons.forEach((c) => c.classList.toggle("or-actif", c === b));
    if (!(await parler(presentation(x, encore)))) return;
    actuel = null; b.classList.remove("or-actif"); ecoute(x.id);
    if (vus.size < liste.length) armer(); else await conclure();
  }
  const conclure = async () => { if (await parler(liste.length > 1 ? PARADE.fin : PARADE.finUn)) finir(); };
  const suivant = () => { const x = liste.find((y) => !vus.has(y.id)); return x ? presenter(x) : conclure(); };
  const rang = h("div", { class: `or-rang or-rang-${liste.length}` });
  for (const x of liste) {
    const b = h("button", { type: "button", class: "or-musicien", "data-t": x.id, "aria-label": `Écouter ${x.nom}`, html: instrumentHTML(x.id) });
    b.addEventListener("click", () => { sfx.tap(); void presenter(x); });
    boutons.set(x.id, b); rang.appendChild(b);
  }
  el.append(rang, h("div", { class: "or-devant", html: calque("orchestre/kiosque-devant") }), h("div", { class: "or-notes", "aria-hidden": "true", html: NOTES }));
  suivreLaMusique(el, (id) => boutons.has(id));
  musique.precharger(liste.map((x) => x.id));
  armer(REPOS.parade + REPOS.consigne);
  return {
    nom: "parade", el: h("div", { class: "es-cadre es-visite or-scene" }, el, boutonFini("J'ai fini d'écouter", () => { sfx.tap(); finir(); })), fin, texte: liste.length > 1 ? PARADE.texte : PARADE.un,
    astuce: "avec quoi pourriez-vous faire un son pareil, dans la maison ?",
    indice(etape) { if (etape >= 2 || vus.size === liste.length) { void suivant(); return ""; } armer(REPOS.parade + REPOS.consigne); return PARADE.encore; },
    reprendre: () => armer(coupee ? 1200 : REPOS.parade),
  };
}
export const nouvel = (x: Instrument): string => `Voici ${x.nom}. ${x.fiche} ${joue(x.id)}`;
/** Un seul instrument, juste avant la première question sur lui : l'hôte dit la phrase ; la scène finit quand il a joué et que plus
 *  personne ne parle (l'enfant a pu toucher l'oreille, Plume, ou l'instrument pour l'entendre encore). */
export function rencontre(dire: Dire, x: Instrument, entendu: (id: string) => void): ScenePartie {
  let finir: () => void = () => {}, fini = false, joueEnCours = false, aJoue = false, secours: ReturnType<typeof setTimeout>;
  const k = kiosque({ instrument: x.id, label: `${Maj(x.nom)}, sur la scène du kiosque`, toucher: () => { if (!fini && !joueEnCours) void dire(joue(x.id)); } });
  const quandToutEstDit = () => { if (aJoue && !joueEnCours && !speech.parle && !recouverte(k.el)) finir(); };
  const lacher = musique.quandJoue((id, entier) => {
    if (id !== null) { joueEnCours = id === x.id; return; }
    if (joueEnCours && entier) aJoue = true;
    joueEnCours = false; setTimeout(quandToutEstDit, 500);
  });
  const veiller = (ms: number) => { secours = setTimeout(() => { if (!k.el.isConnected) lacher(); /* l'enfant est revenu à la carte : rien à retenir */ else if (speech.parle || recouverte(k.el)) veiller(2000); else finir(); }, ms); };
  veiller(REPOS.rencontre);
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; lacher(); clearTimeout(secours); entendu(x.id); r(); } }; });
  return {
    nom: "rencontre", el: h("div", { class: "es-cadre es-visite or-scene" }, k.el, boutonFini("Continuer", () => { sfx.tap(); finir(); })), fin, texte: nouvel(x),
    astuce: "écoutez-le ensemble jusqu'au bout, puis essayez de chanter comme lui.",
    indice(etape) { if (etape >= 2) { finir(); return ""; } return nouvel(x); },
    reprendre: () => { if (aJoue) finir(); else if (!fini) void dire(nouvel(x)); },
  };
}

// ---------- Le concert, à la fin d'une partie ----------
export const CONCERT = {
  texte: "Voici ton orchestre ! Touche un instrument : il joue. Touche-le encore : il se tait.",
  ensemble: "Ils jouent ensemble : c'est un orchestre !",
  encore: "Touche un instrument, pour le faire jouer avec les autres.",
  fin: "Quand ton concert est fini, touche la coche verte.",
};
/** « Frère Jacques », avec les instruments que l'enfant fait entrer et sortir. Rien n'est noté ; si personne ne touche, un
 *  instrument commence tout seul, et la scène finit d'elle-même. */
export function concert(dire: Dire, ids: readonly string[]): ScenePartie {
  let finir: () => void = () => {}, fini = false, ensemble = false, veille: ReturnType<typeof setTimeout> | null = null;
  const fin = new Promise<void>((r) => { finir = () => { if (!fini) { fini = true; if (veille) clearTimeout(veille); orchestre.arreter(); r(); } }; });
  const parties = ids.map((id) => PARTIES.find((p) => p.id === id)!), orchestre = new Concert(parties, () => el.isConnected, () => recouverte(el)), jouent = new Set<string>(), boutons = new Map<string, HTMLElement>();
  const el = h("div", { class: "or-kiosque or-concert", role: "group", "aria-label": "L'orchestre, sur la scène du kiosque" }, h("div", { class: "or-fond", html: calque("orchestre/kiosque-fond") }), h("div", { class: "or-gradin", html: imgHTML("orchestre/gradin") }));
  // quelqu'un parle : la musique se fait toute petite, tout de suite
  const parler = (t: string) => { const dit = dire(t); orchestre.regler(); return dit; };
  const ici = () => !fini && el.isConnected; // la scène est encore devant l'enfant
  const repos = (ms: number) => { if (veille) clearTimeout(veille); veille = setTimeout(() => { if (fini) return; if (!el.isConnected) { finir(); return; } if (recouverte(el) || speech.parle) { repos(Math.min(ms, 2500)); return; } if (jouent.size) finir(); else { basculer(ids[0]); basculer(ids[3] ?? ids[1]); repos(REPOS.fin / 2); } }, ms); };
  function basculer(id: string) {
    const on = !jouent.has(id), b = boutons.get(id)!;
    if (on) jouent.add(id); else jouent.delete(id);
    b.classList.toggle("or-joueur", on); b.setAttribute("aria-pressed", String(on));
    orchestre.basculer(id, on);
    el.classList.toggle("or-joue", jouent.size > 0);
    if (jouent.size >= 3 && !ensemble && orchestre.sonne) { ensemble = true; setTimeout(() => { if (ici() && jouent.size >= 2) void parler(CONCERT.ensemble).then(() => (ici() ? attendre(9000) : undefined)).then(() => { if (ici()) void parler(CONCERT.fin); }); }, 2400); }
  }
  const rang = h("div", { class: "or-rang or-rang-6" });
  for (const id of ids) {
    const x = INSTRUMENT[id], b = h("button", { type: "button", class: "or-musicien", "data-t": id, "aria-pressed": "false", "aria-label": `Faire jouer ${x.nom}`, html: instrumentHTML(id) });
    b.addEventListener("click", () => { if (fini) return; basculer(id); repos(REPOS.fin); });
    boutons.set(id, b); rang.appendChild(b);
  }
  el.append(rang, h("div", { class: "or-devant", html: calque("orchestre/kiosque-devant") }), h("div", { class: "or-notes", "aria-hidden": "true", html: NOTES }));
  void orchestre.charger();
  repos(REPOS.concert + REPOS.consigne);
  return {
    nom: "concert", el: h("div", { class: "es-cadre es-visite or-scene" }, el, boutonFini("Mon concert est fini", () => { sfx.sticker(); finir(); })), fin, texte: CONCERT.texte,
    astuce: "tapez dans vos mains en même temps que la musique, puis chantez Frère Jacques ensemble.",
    indice(etape) {
      if (etape >= 4) return CONCERT.fin; // (la coche finit le concert ; Plume ne l'arrête pas au milieu)
      if (etape >= 2) { const id = ids.find((x) => !jouent.has(x)); if (id) basculer(id); repos(REPOS.fin); return ""; }
      return CONCERT.encore;
    },
  };
}

export const ORCHESTRE_SCENE_CSS = `
.or-kiosque{position:relative;flex:none;width:max(280px,calc(var(--u) * 480));aspect-ratio:1;border-radius:var(--rayon-grand,28px);overflow:hidden;border:max(2px,calc(var(--u,1px) * 3)) solid var(--bord,#E8DCC6);box-shadow:var(--ombre-douce)}
.or-fond,.or-devant,.or-notes{position:absolute;inset:0;pointer-events:none}
.or-touche{cursor:pointer;-webkit-tap-highlight-color:transparent}
.or-place{position:absolute;left:26%;bottom:9%;width:48%;height:48%;pointer-events:none}
.or-place img{width:100%;height:100%;object-fit:contain;display:block}
.or-rideau{position:absolute;top:12%;height:64%;width:48.5%;transition:transform .6s ease-in-out;transform:translateX(-80%)}
.or-rideau img{width:100%;height:100%;display:block}
.or-rideau-g{left:2.6%}
.or-rideau-d{right:2.6%;transform:translateX(80%)}
.or-rideau-d img{transform:scaleX(-1)}
.or-ferme .or-rideau{transform:none}
.or-ferme .or-place{visibility:hidden}
.or-note{position:absolute;width:9%;opacity:0}
.or-note-1{left:24%;top:46%}.or-note-2{left:47%;top:40%}.or-note-3{left:68%;top:47%}
.or-joue .or-note{animation:or-monte 2.4s ease-out infinite}
.or-joue .or-note-2{animation-delay:.8s}.or-joue .or-note-3{animation-delay:1.6s}
@keyframes or-monte{0%{opacity:0;transform:translateY(40%) rotate(-6deg)}22%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translateY(-190%) rotate(8deg)}}
.or-jeu{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:max(16px,calc(var(--u) * 34))}
.or-cartes{display:flex;flex-wrap:wrap;justify-content:center;gap:max(12px,calc(var(--u) * 20))}
.or-jeu .vh-reponse{width:max(112px,calc(var(--u) * 180))}
.or-carte{width:max(104px,calc(var(--u) * 214));aspect-ratio:1;padding:max(8px,calc(var(--u) * 14));display:flex;align-items:center;justify-content:center}
.or-carte img{width:100%;height:100%;object-fit:contain;display:block}
.or-carte[data-say]{align-items:flex-end}
.or-carte[data-say]>img,.or-carte[data-say]>.or-famille{height:86%}
.or-grandes .or-carte{width:max(120px,calc(var(--u) * 270))}
.or-quatre .or-carte{width:max(120px,calc(var(--u) * 224))}
.or-deux .or-carte{width:max(130px,calc(var(--u) * 240))}
.or-animal{font-size:max(64px,calc(var(--u) * 128));line-height:1}
.or-animal .emo-img img,.or-animal img{width:100%;height:100%}
.or-famille{display:flex;align-items:center;justify-content:center;width:100%;height:100%}
.or-famille img{width:54%;height:80%}
.or-famille img+img{margin-left:-6%}
.or-colonne{flex-direction:column}
.or-geste{height:max(110px,calc(var(--u) * 190));aspect-ratio:1;padding:max(6px,calc(var(--u) * 10));border-radius:26%;background:#EAF4FB;opacity:0;transition:opacity .35s ease-out;pointer-events:none}
.or-geste.vu{opacity:1}
.or-geste img{width:100%;height:100%;object-fit:contain;display:block}
.or-dire{display:flex;flex-direction:column;align-items:center;gap:max(10px,calc(var(--u) * 18))}
.or-scene .or-kiosque{width:min(100%,max(300px,calc(var(--u) * 480)))}
.or-rang{position:absolute;left:4%;right:4%;bottom:5%;display:flex;justify-content:center;align-items:flex-end;gap:2%}
.or-rang-6{flex-wrap:wrap;bottom:2%;row-gap:0}
.or-gradin{position:absolute;left:8%;width:84%;bottom:17%;pointer-events:none}
.or-gradin img{width:100%;display:block}
.or-musicien{width:31.5%;aspect-ratio:1;padding:1%;background:none;border:0;border-radius:24%;transition:transform .3s ease-out,opacity .3s ease-out;-webkit-tap-highlight-color:transparent}
.or-rang-1 .or-musicien{width:46%}
.or-rang-2 .or-musicien{width:40%}
.or-rang-6 .or-musicien{width:29.5%}
.or-musicien img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}
.or-actif{transform:scale(1.12)}
.or-vu::after,.or-joueur::after{content:"";position:absolute;right:3%;bottom:3%;width:17%;aspect-ratio:1;border-radius:50%;background:#23824A;border:2.5px solid #fff}
.or-musicien{position:relative}
.or-concert .or-musicien img{transition:filter .3s ease-out}
.or-concert .or-musicien:not(.or-joueur) img{filter:brightness(.62) saturate(.75)}
.or-concert .or-joueur{background:radial-gradient(closest-side,rgba(255,238,180,.75),rgba(255,238,180,0))}
.or-concert .or-joueur img{animation:or-danse 1.154s ease-in-out infinite alternate;transform-origin:50% 90%}
@keyframes or-danse{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}
@media (orientation:portrait){
  .or-jeu{flex-direction:column}
  .or-kiosque{width:max(280px,calc(var(--u) * 480))}
  .or-carte{width:max(104px,calc(var(--u) * 230))}
  .or-quatre{display:grid;grid-template-columns:auto auto}
  .or-quatre .or-carte{width:max(130px,calc(var(--u) * 300))}
  .or-scene .or-kiosque{width:min(100%,max(300px,calc(var(--u) * 700)))}
}
@media (prefers-reduced-motion:reduce){.or-rideau,.or-musicien,.or-geste,.or-concert .or-musicien img{transition:none}.or-joue .or-note{animation:none;opacity:1}.or-concert .or-joueur img{animation:none}}
`;
