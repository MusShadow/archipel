// Espace parent (protégé par code) et premier lancement.
import { META, META_BY_ID } from "../activities";
import { app, createProfile, type Intake } from "../app";
import { DEFIS, GRAPHEME_ORDER, READING_LEVELS } from "../content";
import { DAY, DOMAINS, MASTERY_LABEL, SKILLS, masteryOf, type DomainId, type Mastery } from "../core";
import { FLAG_BY_CODE, FLAGS } from "../flags";
import { nav } from "../nav";
import { appliquerReglages, defaultData, derniereActivite, frenchVoiceLabel, natural, normalize, readV1, saveData, sfx, speech, storageFailed, voice, COMMUNS, VOICE_SLOTS, type AppData, type Profile, type TriSettings, type VoixMode } from "../services";
import { CLES } from "../identite";
import { COMPETENCES_PREMIERS_PAS, MINUTES_PREMIERS_PAS, activiteOuverte, minutesDeSeance, niveauMax, parcoursPropose, premiersPas, type Parcours } from "../parcours";
import { accepterSon, etatSon, refuserSon, reglerConnus, sonPropose, type EtatSon } from "../sons";
import { nomDeVoix, sansSons, son } from "../voix";
import { apiKey } from "../stories";
import { h, plumeSVG } from "../ui";
import { COMPAGNONS, NOM_COMPAGNON, compagnonLibre } from "../compagnons";
import { compagnonHTML } from "../design/dessins";
import { pinPad, sheet } from "./common";
import { gallery } from "./draw";
import { storiesTab } from "./histoires";

/** « de Lou », « d'Élio », « d'Hugo » : le titre des cartes de réglages de chaque enfant. */
export const deNom = (nom: string) => (/^[aeiouyàâäéèêëîïôöùûüœæh]/i.test(nom.trim()) ? `d'${nom.trim()}` : `de ${nom.trim()}`);

export function registerParentScreens() {
  nav.parent = parentSpace;
  nav.setup = setupFlow;
}

const COLORS = ["#FFC145", "#FF7F50", "#E85D9A", "#8C6BE0", "#3D8BEA", "#1FA9B5", "#34B37A"];
const MASTERY_STYLE: Record<Mastery, string> = {
  "nouveau": "background:#EEE8DD;color:#5B6475",
  "decouverte": "background:#FFF0C9;color:#7A5600",
  "en-cours": "background:#DCE9FB;color:#245FA8",   // livraison 5 : 5,2 pour 1 (4,1 avant)
  "acquise": "background:#D5F0E1;color:#176B45",    // 5,4 pour 1 (4,4 avant)
  "consolidee": "background:#1E7A50;color:#fff",
};
const ageLabel = (m: number) => `${Math.floor(m / 12)} ans${m % 12 ? ` ${m % 12} mois` : ""}`;
// « Lou », « Lou et Élio », « Lou, Élio et Nina »
const noms = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} et ${xs[xs.length - 1]}`);
const jour = (t: number) => {
  const d = new Date(t);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });
};
// Une sauvegarde collée : du JSON, puis normalisé ; jamais d'exception qui laisserait le bouton sans réponse.
function lireSauvegarde(texte: string): AppData | "invalide" | "vide" {
  try {
    const d = normalize(JSON.parse(texte));
    return d.profiles.length ? d : "vide";
  } catch { return "invalide"; }
}
// Livraison 5 : « Tout effacer » efface vraiment tout ce que la v2 garde sur l'appareil (progrès, dessins, voix du
// parent, clé API), jamais ce qui appartient à la première version.
function toutEffacer() {
  apiKey.set("");
  try {
    const cles: string[] = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("archipel2.")) cles.push(k); }
    for (const k of cles) localStorage.removeItem(k);
  } catch { /* rien */ }
  voice.relire(); // les enregistrements du parent (communs et par enfant) sont partis avec les clés
  app.data = defaultData(); saveData(app.data);
  appliquerReglages(app.data.settings);
}
const fmtDate = (t: number) => new Date(t).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const round = (x: number) => Math.round(x);

// Groupe d'options exclusives (boutons), pour éviter les listes déroulantes sur tablette.
function opts<T>(choices: { label: string; value: T }[], current: T, onChange: (v: T) => void) {
  const wrap = h("div", { class: "opts", role: "radiogroup" });
  const draw = (cur: T) => {
    wrap.replaceChildren(...choices.map((c) => h("button", {
      type: "button", class: `opt${c.value === cur ? " on" : ""}`, role: "radio", "aria-checked": String(c.value === cur),
      onclick: () => { draw(c.value); onChange(c.value); },
    }, c.label)));
  };
  draw(current);
  return wrap;
}
const field = (label: string, ...inner: (HTMLElement | string)[]) => h("div", { class: "field" }, h("span", {}, label), ...inner);

// Choix du compagnon de voyage (livraison 2) : huit bébés animaux, coiffés du chapeau de la couleur choisie.
function choixCompagnon(etat: () => { avatar: string; color: string }, choisir: (a: string) => void) {
  const row = h("div", { class: "compagnons", role: "group", "aria-label": "Compagnon de voyage" });
  const draw = () => row.replaceChildren(...COMPAGNONS.map((a) => {
    const on = a === etat().avatar;
    return h("button", { type: "button", class: `cp-choix${on ? " on" : ""}`, "aria-label": NOM_COMPAGNON[a], "aria-pressed": String(on),
      html: compagnonHTML(a, etat().color), onclick: () => { choisir(a); draw(); } });
  }));
  draw();
  return { el: row, draw };
}

// ---------- Le parcours d'un enfant (livraison 6, lot 2, D32) ----------
const PARCOURS_TEXTE: Record<Parcours, string> = {
  explorateur: "Toutes les îles et toutes les activités, du premier au dernier niveau.",
  premiers: "Pour 3-4 ans : le début de quinze activités, sans rien à lire (les sons, les chants, compter jusqu'à 6, les formes, les émotions, le corps, les métiers, la musique, le dessin…), et le coin calme. Deux réponses au début, des séances de 8 minutes ; le Port des Voyages dort encore. Les réponses attendent la fin de la question (Réglages › Écoute). Le mode accompagné est conseillé.",
};
function champParcours(actuel: Parcours, changer: (v: Parcours) => void) {
  const texte = h("p", { class: "muted", style: "margin-top:6px;font-weight:400", "data-parcours-texte": "" }, PARCOURS_TEXTE[actuel]);
  return field("Son parcours", opts<Parcours>([{ label: "Explorateur", value: "explorateur" }, { label: "Premiers pas (3-4 ans)", value: "premiers" }], actuel, (v) => { texte.textContent = PARCOURS_TEXTE[v]; changer(v); }), texte);
}

// ---------- Les sons, un par un (livraison 6, lot 2, D24) ----------
const ETAT_SON: Record<EtatSon, { texte: string; signe: string }> = {
  connu: { texte: "connu", signe: "✓" }, acquis: { texte: "semble acquis", signe: "★" }, retrouve: { texte: "retrouvé un jour", signe: "••" },
  montre: { texte: "montré", signe: "•" }, vu: { texte: "présenté", signe: "◦" }, nouveau: { texte: "pas encore", signe: "" },
};
let dernierChoixSon = -1e9; // la proposition du son suivant arrive au même endroit : un double appui n'en ajoute pas deux
/** « Le son m semble acquis. L'ajouter aux sons connus ? » : l'appli propose, le parent décide. */
function propositionSon(p: Profile, apres: () => void): HTMLElement | null {
  const g = sonPropose(p);
  if (!g) return null;
  const agir = (f: () => void) => { if (performance.now() - dernierChoixSon < 700) return; dernierChoixSon = performance.now(); f(); app.save(); apres(); };
  return h("div", { class: "note", "data-son-propose": g, style: "display:flex;flex-direction:column;gap:10px;background:#EAF7F0;border-color:#A9DCC1" },
    h("div", {}, h("b", {}, `Le son « ${g} » semble acquis.`), ` ${p.name} l'a montré puis retrouvé sans aide, deux jours différents. L'ajouter aux sons connus ? Ils décident des mots de « Lis et trouve » et des histoires.`),
    h("div", { class: "p-row" },
      h("button", { type: "button", class: "pbtn", onclick: () => agir(() => accepterSon(p)) }, "Ajouter"),
      h("button", { type: "button", class: "pbtn ghost", onclick: () => agir(() => refuserSon(p)) }, "Pas encore")));
}
function carteSons(p: Profile): HTMLElement {
  const puces = GRAPHEME_ORDER.map((g) => {
    const e = etatSon(p, g), t = ETAT_SON[e];
    return h("button", { type: "button", class: `gchip son-${e}`, "data-son": g, "data-etat": e, "aria-label": `Écouter le son ${sansSons(son(g))} (${t.texte})`, onclick: () => { sfx.unlock(true); void speech.say(`${son(g)}.`); } },
      h("span", {}, g), h("i", { "aria-hidden": "true" }, t.signe));
  });
  const legende = (["connu", "acquis", "retrouve", "montre", "vu"] as EtatSon[]).map((e) => `${ETAT_SON[e].signe} ${ETAT_SON[e].texte}`).join("   ");
  return h("div", { class: "p-card" }, h("h2", {}, "Les sons des lettres"),
    h("p", { class: "muted", style: "margin:6px 0 10px" }, "Avec « Les sons de Mona ». Touchez un son pour l'écouter : c'est lui qu'il faut dire (« mmm »), pas le nom de la lettre (« ème »)."),
    h("div", { class: "gchips" }, ...puces),
    h("p", { class: "muted", style: "margin-top:8px;white-space:pre-wrap" }, legende),
    h("p", { class: "muted", style: "margin-top:6px" }, "Un son semble acquis après deux jours réussis : montré, puis retrouvé, sans aide et sans se tromper ; une erreur efface le dernier jour réussi. Voix des sons : extraits modifiés du corpus SIWIS (Honnet, Lazaridis, Garner et Yamagishi, 2017), licence CC BY 4.0."));
}

// ---------- Questionnaire de repères (création d'un profil) ----------
function intakeForm(o: { submitLabel: string; onSubmit: (i: Intake) => void; onCancel?: () => void }) {
  const i: Intake = { name: "", ageMonths: 54, color: COLORS[0], readingK: 11, countTo: 20, flags: 1, avatar: compagnonLibre(app.data.profiles.map((q) => q.avatar)) };
  const cp = choixCompagnon(() => ({ avatar: i.avatar!, color: i.color }), (a) => { i.avatar = a; });
  const name = h("input", { type: "text", maxlength: "20", autocomplete: "off", placeholder: "Prénom", "aria-label": "Prénom" }) as HTMLInputElement;
  const years = h("select", { "aria-label": "Âge en années" }, ...[3, 4, 5, 6, 7, 8].map((y) => h("option", { value: y, selected: y === 4 }, `${y} ans`))) as HTMLSelectElement;
  const months = h("select", { "aria-label": "Mois en plus" }, ...Array.from({ length: 12 }, (_, m) => h("option", { value: m, selected: m === 6 }, `${m} mois`))) as HTMLSelectElement;
  const sw = h("div", { class: "swatches" });
  const drawSw = () => sw.replaceChildren(...COLORS.map((c) => h("button", { type: "button", class: `swatch${c === i.color ? " on" : ""}`, style: `background:${c}`, "aria-label": `Couleur ${c}`, onclick: () => { i.color = c; drawSw(); cp.draw(); } })));
  drawSw();
  // Livraison 6, lot 2 : « Premiers pas » est proposé avant 4 ans ; le parent décide, et peut changer d'avis plus tard.
  let choisi = false; // le parcours choisi à la main : l'âge ne le change plus
  type Repere = "readingK" | "countTo" | "flags";
  const touches = new Set<Repere>(); // un repère choisi à la main reste ; les autres suivent le parcours
  const age = () => Number(years.value) * 12 + Number(months.value);
  const parcours = h("div", {}), reperes = h("div", { style: "display:flex;flex-direction:column;gap:14px" });
  const dessinerParcours = () => {
    parcours.replaceChildren(champParcours(i.parcours ?? "explorateur", (v) => { choisi = true; i.parcours = v; departDe(v); }));
    reperes.replaceChildren(
      field("En lecture, il ou elle…", opts(READING_LEVELS.map((r) => ({ label: r.label, value: r.k })), i.readingK, (v) => { touches.add("readingK"); i.readingK = v; })),
      field("Il ou elle compte (sans se tromper) jusqu'à…", opts([5, 10, 20, 30, 60, 100].map((n) => ({ label: String(n), value: n })), i.countTo, (v) => { touches.add("countTo"); i.countTo = v; })),
      ...(i.parcours === "premiers" ? [] : [field("Drapeaux du monde", opts([{ label: "Pas encore", value: 0 as const }, { label: "Quelques-uns", value: 1 as const }, { label: "Beaucoup", value: 2 as const }], i.flags, (v) => { touches.add("flags"); i.flags = v; }))]));
  };
  // les repères de départ d'un enfant plus jeune ne sont pas ceux d'un enfant de 5 ans
  const DEPARTS: Record<Parcours, Pick<Intake, Repere>> = { premiers: { readingK: 0, countTo: 5, flags: 0 }, explorateur: { readingK: 11, countTo: 20, flags: 1 } };
  const departDe = (v: Parcours) => {
    const d = { ...DEPARTS[v] };
    for (const k of touches) delete (d as Partial<Pick<Intake, Repere>>)[k];
    Object.assign(i, d);
    dessinerParcours();
  };
  const ageChange = () => { const v = parcoursPropose(age()); if (!choisi && v !== (i.parcours ?? "explorateur")) { i.parcours = v; departDe(v); } };
  years.addEventListener("change", ageChange); months.addEventListener("change", ageChange);
  dessinerParcours();
  const err = h("p", { class: "muted", style: "color:#B42318;min-height:1em" });
  const form = h("div", { style: "display:flex;flex-direction:column;gap:14px" },
    field("Prénom de l'enfant", name),
    field("Âge", h("div", { class: "p-row" }, years, months)),
    field("Sa couleur", sw),
    field("Son compagnon de voyage (il porte un chapeau de sa couleur)", cp.el),
    parcours, reperes,
    h("p", { class: "muted" }, "Ces repères servent seulement de point de départ : l'appli s'ajuste ensuite toute seule, en douceur."),
    err,
    h("div", { class: "p-row" },
      h("button", {
        type: "button", class: "pbtn", onclick: () => {
          i.name = name.value.trim();
          if (!i.name) { err.textContent = "Indiquez un prénom (ou un surnom)."; name.focus(); return; }
          i.ageMonths = age();
          o.onSubmit({ ...i });
        },
      }, o.submitLabel),
      o.onCancel ? h("button", { type: "button", class: "pbtn ghost", onclick: () => o.onCancel!() }, "Annuler") : null));
  return form;
}

// ---------- Premier lancement ----------
function setupFlow() {
  const box = h("div", { class: "box" });
  const screen = h("div", { class: "screen setup parent" }, box);
  app.show(screen);
  welcome();

  function welcome() {
    box.replaceChildren(
      h("div", { style: "display:flex;align-items:center;gap:14px" }, h("div", { style: "width:92px;height:74px;flex:0 0 auto", html: plumeSVG() }), h("h1", {}, "Bienvenue dans Archipel")),
      h("p", { style: "margin:0;font-size:15px;line-height:1.5" }, "Deux minutes de réglages pour l'adulte, avant le premier voyage :"),
      h("ul", {}, h("li", {}, "un code parent à 4 chiffres, qui protège les réglages ;"), h("li", {}, "le profil de votre enfant, avec quelques repères pour bien démarrer.")),
      h("div", { class: "note" }, "Pas de publicité, pas d'achat, pas de compte, pas d'inconnus. Les progrès restent sur cet appareil : rien n'est envoyé."),
      h("div", { class: "p-row" }, h("button", { type: "button", class: "pbtn", onclick: () => pinStep() }, "Commencer"),
        h("button", { type: "button", class: "pbtn ghost", "data-reprendre": "1", onclick: () => reprendre() }, "J'ai une sauvegarde")));
  }
  // Livraison 5 : passer de la première version (ou d'un autre iPad) à Archipel 2 dès le premier lancement, sans créer
  // un profil pour rien. Sur l'iPad, chaque icône a son stockage : on colle la sauvegarde copiée dans l'autre icône.
  function reprendre(erreur = "") {
    const input = h("textarea", { class: "data", placeholder: "Collez ici une sauvegarde…", "aria-label": "Sauvegarde à importer" }) as HTMLTextAreaElement;
    const msg = h("p", { class: "muted", style: "min-height:1em;margin:0" }, erreur);
    const PLEIN = "L'appareil n'a pas pu enregistrer ces progrès (mémoire pleine ?). Rien n'a été changé.";
    const prendre = (d: AppData) => {
      const fin = (avecCode: boolean) => box.replaceChildren(
        h("h1", {}, "Tout est prêt !"),
        h("p", { style: "margin:0;font-size:15px;line-height:1.5" }, `Les progrès de ${noms(d.profiles.map((x) => x.name))} sont repris, avec leurs réglages.`),
        h("ul", {},
          h("li", {}, avecCode ? "Le code parent est celui de la sauvegarde. Pour revenir ici, maintenez le petit cadenas de l'accueil, puis tapez-le." : "Pour revenir ici, maintenez le petit cadenas de l'accueil, puis tapez votre code."),
          h("li", {}, "Restent dans l'autre icône : les dessins de la galerie, les enregistrements du studio voix et la clé des histoires sur mesure.")),
        h("div", { class: "p-row" }, h("button", { type: "button", class: "pbtn", onclick: () => nav.start() }, "C'est parti !")));
      const garder = () => {
        app.data = d;
        if (!app.save()) { app.data = defaultData(); msg.textContent = PLEIN; return false; }
        appliquerReglages(d.settings);
        return true;
      };
      // une sauvegarde sans code parent : on le choisit d'abord, rien n'est gardé avant
      if (d.pin) { if (garder()) fin(true); }
      else pinStep(() => { const pin = app.data.pin; d.pin = pin; if (garder()) fin(false); else { app.data.pin = pin; reprendre(PLEIN); } });
    };
    const v1 = readV1();
    box.replaceChildren(
      h("h1", {}, "Reprendre une sauvegarde"),
      // sur Safari ou un ordinateur, la première version partage le stockage : sa reprise vient en premier
      ...(v1 ? [h("div", { class: "note" }, `La première version est aussi utilisée sur cet appareil, avec ${noms(v1.profiles.map((x) => x.name))}${derniereActivite(v1) ? ` (dernière séance le ${jour(derniereActivite(v1)!)})` : ""}. `,
        h("button", { type: "button", class: "pbtn", style: "margin-top:8px", onclick: () => prendre(v1) }, "Reprendre ces progrès"))] : []),
      h("p", { style: "margin:0;font-size:15px;line-height:1.5" }, `${v1 ? "Sinon, dans" : "Dans"} l'autre icône Archipel : espace parent › Données › Copier la sauvegarde. Revenez ici, puis collez-la dans le cadre.`),
      input, msg,
      h("div", { class: "p-row" },
        h("button", { type: "button", class: "pbtn", onclick: () => {
          const d = lireSauvegarde(input.value);
          if (d === "invalide") { msg.textContent = "Ce texte n'est pas une sauvegarde Archipel valide."; return; }
          if (d === "vide") { msg.textContent = "Aucun profil trouvé dans cette sauvegarde."; return; }
          prendre(d);
        } }, "Restaurer cette sauvegarde"),
        h("button", { type: "button", class: "pbtn ghost", onclick: () => welcome() }, "Retour")));
  }
  function pinStep(ensuite: () => void = profileStep) {
    let first = "";
    const pad = pinPad({
      title: "Choisissez un code parent",
      subtitle: "4 chiffres, faciles à retenir pour vous.",
      check: (pin) => {
        if (!first) { first = pin; pad.setSubtitle("Saisissez-le une seconde fois pour confirmer."); pad.reset(); return true; }
        if (pin === first) { app.data.pin = pin; app.save(); ensuite(); return true; }
        first = ""; pad.setSubtitle("Les deux codes ne correspondent pas. Recommencez."); return false;
      },
      onCancel: () => welcome(),
    });
    box.replaceChildren(pad.el);
  }
  function profileStep() {
    box.replaceChildren(h("h1", {}, "Le profil de votre enfant"),
      intakeForm({ submitLabel: "Créer le profil", onSubmit: (i) => { const p = createProfile(i); app.data.profiles.push(p); app.data.activeId = p.id; app.save(); doneStep(p); } }));
  }
  function doneStep(p: Profile) {
    box.replaceChildren(
      h("h1", {}, "Tout est prêt !"),
      h("ul", {},
        h("li", {}, `Une séance dure ${minutesDeSeance(p, app.data.settings.sessionMinutes)} minutes : le soleil de la carte se couche à la fin.`),
        h("li", {}, "Pour revenir ici, maintenez le petit cadenas de l'accueil, puis tapez votre code."),
        h("li", {}, "Montez le son : Plume lit toutes les consignes à voix haute.")),
      h("div", { class: "p-row" }, h("button", { type: "button", class: "pbtn", onclick: () => nav.start() }, `C'est parti pour ${p.name} !`)));
  }
}

// ---------- Espace parent ----------
type Tab = "suivi" | "histoires" | "profils" | "reglages" | "voix" | "donnees";
const TABS: { id: Tab; label: string }[] = [
  { id: "suivi", label: "Suivi" }, { id: "histoires", label: "Histoires" }, { id: "profils", label: "Profils" }, { id: "reglages", label: "Réglages" }, { id: "voix", label: "Studio voix" }, { id: "donnees", label: "Données" },
];

function parentSpace(tab?: string) {
  let current: Tab = (TABS.find((t) => t.id === tab)?.id) ?? "suivi";
  let pid = app.profile?.id ?? null;
  const goalMsg = h("span", { style: "display:block;color:#B42318;margin-top:4px" });
  const body = h("div", { class: "p-wrap" });
  const tabsEl = h("div", { class: "p-tabs", role: "tablist" });
  const kidsEl = h("div", { class: "p-row" });
  const screen = h("div", { class: "screen parent" },
    h("div", { class: "p-head" },
      h("h1", {}, "Espace parent"),
      h("div", { class: "grow" }),
      kidsEl,
      h("button", { type: "button", class: "pbtn", onclick: () => nav.start() }, "Retour au jeu")),
    tabsEl, body);
  app.show(screen);
  render();

  function prof(): Profile | null { return app.data.profiles.find((p) => p.id === pid) ?? app.data.profiles[0] ?? null; }
  function render() {
    tabsEl.replaceChildren(...TABS.map((t) => h("button", { type: "button", role: "tab", "aria-selected": String(t.id === current), class: `p-tab${t.id === current ? " on" : ""}`, onclick: () => { current = t.id; render(); } }, t.label)));
    kidsEl.replaceChildren(...app.data.profiles.map((p) => h("button", {
      type: "button", class: `kidchip${p.id === prof()?.id ? " on" : ""}`, onclick: () => { pid = p.id; app.data.activeId = p.id; app.save(); render(); },
    }, h("span", { class: "mini", html: compagnonHTML(p.avatar, p.color) }), p.name)));
    const p = prof();
    body.replaceChildren();
    if (current === "suivi") body.append(...(p ? suivi(p) : [h("p", {}, "Aucun profil.")]));
    if (current === "histoires") body.append(...(p ? storiesTab(p, render) : [h("p", {}, "Aucun profil.")]));
    if (current === "profils") body.append(...profils());
    if (current === "reglages") body.append(...reglages(p));
    if (current === "voix") body.append(...studio());
    if (current === "donnees") body.append(...donnees());
    body.scrollTop = 0;
  }

  // ----- Suivi -----
  function suivi(p: Profile): HTMLElement[] {
    const st = app.data.settings;
    const since = Date.now() - 7 * DAY;
    const week = app.minutesThisWeek(p);
    const sessions = p.sessions.filter((s) => s.start >= since);
    const total = Object.values(week).reduce<number>((a, b) => a + (b ?? 0), 0);
    const logs = p.log.filter((l) => l.t >= since);
    const alone = logs.filter((l) => l.correct && l.hints === 0).length;
    const helped = logs.filter((l) => l.hints > 0).length;
    const goal = st.sessionsPerWeek * minutesDeSeance(p, st.sessionMinutes);

    const kpis = h("div", { class: "kpis" },
      kpi(`${round(total)} min`, `cette semaine (repère : ${goal} min)`),
      kpi(String(sessions.length), `séance${sessions.length > 1 ? "s" : ""} sur 7 jours`),
      kpi(String(logs.length), "exercices faits"),
      kpi(logs.length ? `${round((100 * alone) / logs.length)} %` : "–", "réussis seul, du premier coup"));
    // « Premiers pas » : seulement les matières et les compétences de ce parcours
    const dansParcours = (s: (typeof SKILLS)[number]) => !premiersPas(p) || COMPETENCES_PREMIERS_PAS.includes(s.id) || s.activity === "dessin";
    // (les objectifs choisis dans l'autre parcours sont gardés, sans compter parmi les trois)
    const objectifs = p.goals.filter((g) => { const s = SKILLS.find((x) => x.id === g); return !!s && dansParcours(s); });
    const usedDomains: DomainId[] = DOMAINS.filter((d) => META.some((m) => m.domain === d.id && (activiteOuverte(m.id, p) || m.id === "dessin"))).map((d) => d.id);
    const maxMin = Math.max(5, ...usedDomains.map((d) => week[d] ?? 0));
    const bars = h("div", { class: "bars" }, ...usedDomains.map((d) => {
      const def = DOMAINS.find((x) => x.id === d)!;
      const m = week[d] ?? 0;
      return h("div", { class: "bar" }, h("span", {}, def.label), h("div", { class: "track" }, h("div", { class: "fill", style: `width:${(100 * m) / maxMin}%;background:${def.color}` })), h("span", { class: "muted" }, `${round(m)} min`));
    }));
    const week1 = h("div", { class: "p-card" }, h("h2", {}, "Cette semaine"), kpis, h("div", { style: "height:14px" }), bars,
      helped / Math.max(1, logs.length) > 0.4 ? h("p", { class: "muted", style: "margin-top:12px" }, "Plume aide souvent en ce moment : c'est normal quand on découvre. L'appli propose des exercices un peu plus simples tant que c'est le cas.") : null);

    const skillCards = usedDomains.map((d) => {
      const def = DOMAINS.find((x) => x.id === d)!;
      const acts = META.filter((a) => a.domain === d && a.maxLevel > 1 && activiteOuverte(a.id, p));
      const rows = SKILLS.filter((s) => s.domain === d && s.activity && dansParcours(s)).map((s) => {
        const m = masteryOf(s, p.skills[s.id]);
        const n = p.skills[s.id]?.n ?? 0;
        const goal = p.goals.includes(s.id);
        const star = h("button", { type: "button", class: `goalbtn${goal ? " on" : ""}`, "aria-pressed": String(goal), "aria-label": goal ? `Retirer l'objectif : ${s.label}` : `Choisir comme objectif : ${s.label}`, title: "Objectif de la semaine" }, goal ? "★" : "☆");
        star.addEventListener("click", () => {
          if (goal) p.goals = p.goals.filter((g) => g !== s.id);
          else if (objectifs.length >= 3) { goalMsg.textContent = "Trois objectifs au plus : retirez-en un d'abord."; return; }
          else p.goals.push(s.id);
          app.save(); render();
        });
        return h("div", { class: "skillrow" }, h("span", { class: "p-row", style: "gap:6px;flex-wrap:nowrap" }, star, h("span", {}, s.label)), h("span", { class: "p-row", style: "gap:8px;flex-wrap:nowrap" }, n ? h("span", { class: "muted" }, `${n} essai${n > 1 ? "s" : ""}`) : null, h("span", { class: "chip", style: MASTERY_STYLE[m] }, MASTERY_LABEL[m])));
      });
      const levels = acts.map((a) => { const max = niveauMax(a, p); return `${a.title} : niveau ${Math.min(max, p.stairs[a.id]?.level ?? 1)} sur ${max}`; }).join(" · ");
      return h("div", { class: "p-card" }, h("h2", { style: `color:var(--ile-${def.island}-fonce)` }, def.label), ...rows, h("p", { class: "muted", style: "margin-top:8px" }, levels));
    });

    const flagsSeen = Object.entries(p.flags).filter(([c, s]) => s.seen > 0 && FLAG_BY_CODE[c]);
    const solid = flagsSeen.filter(([, s]) => s.ok >= 3 && s.ok / s.seen >= 0.7);
    const toReview = flagsSeen.filter(([, s]) => !(s.ok >= 3 && s.ok / s.seen >= 0.7)).sort((a, b) => a[1].ok / a[1].seen - b[1].ok / b[1].seen).slice(0, 8);
    const flagsCard = h("div", { class: "p-card" }, h("h2", {}, "Drapeaux"),
      h("p", {}, `${flagsSeen.length} découvert${flagsSeen.length > 1 ? "s" : ""} sur ${FLAGS.length}, dont ${solid.length} bien reconnu${solid.length > 1 ? "s" : ""}.`),
      toReview.length ? h("p", { class: "muted", style: "margin-top:6px" }, `À revoir : ${toReview.map(([c]) => FLAG_BY_CODE[c].name).join(", ")}.`) : null);

    const ideas: string[] = [], minuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1); // « Pico a dit » garde sa majuscule
    for (const a of META.filter((x) => activiteOuverte(x.id, p) || x.id === "dessin")) {
      const states = a.skills.map((id) => masteryOf(SKILLS.find((s) => s.id === id)!, p.skills[id]));
      if (states.includes("en-cours")) ideas.push(`${a.title} : en bonne voie. À la maison : ${minuscule((DEFIS[a.id] ?? [])[0] ?? "")}`);
    }
    if (!sessions.length) ideas.push("Pas encore de séance cette semaine : une séance courte suffit pour garder le fil.");
    const ideasCard = h("div", { class: "p-card" }, h("h2", {}, "Pistes pour la semaine"),
      ideas.length ? h("ul", { style: "margin:0;padding-left:18px;line-height:1.55;font-size:14px" }, ...ideas.slice(0, 4).map((t) => h("li", {}, t))) : h("p", { class: "muted" }, "Les pistes apparaîtront après quelques séances."));

    const last = p.sessions.slice(-6).reverse();
    const hist = h("div", { class: "p-card" }, h("h2", {}, "Dernières séances"),
      last.length ? h("div", { class: "p-list" }, ...last.map((s) => {
        const mins = Object.values(s.minutes).reduce<number>((a, b) => a + (b ?? 0), 0);
        const names = s.activities.map((id) => META_BY_ID[id]?.title ?? id).join(", ");
        return h("div", { class: "p-item" }, h("div", { class: "grow" }, h("b", {}, fmtDate(s.start)), h("div", { class: "muted" }, names || "—")), h("span", { class: "muted" }, `${Math.max(1, round(mins))} min`));
      })) : h("p", { class: "muted" }, "Aucune séance pour l'instant."));

    const goalNames = objectifs.map((g) => SKILLS.find((s) => s.id === g)?.label).filter(Boolean);
    return [
      h("p", { class: "muted" }, `${p.name}, ${ageLabel(p.ageMonths)}. Les compétences passent par : découverte, en cours, acquise, puis consolidée (réussie seul, sous deux formes, et encore quelques jours plus tard).`),
      propositionSon(p, render),
      h("div", { class: "note", style: "background:#F2F7FF;border-color:#C9DAF5" },
        h("b", {}, "Objectifs : "), goalNames.length ? `${goalNames.join(" · ")}. ` : "aucun pour l'instant. ",
        "Touchez l'étoile d'une compétence (trois au plus) : Plume proposera plus souvent les activités qui la travaillent.", goalMsg),
      h("div", { class: "p-grid" }, week1, ideasCard),
      h("div", { class: "p-grid" }, carteSons(p), ...skillCards, premiersPas(p) ? null : flagsCard),
      hist,
    ].filter((x): x is HTMLElement => !!x);
  }
  function kpi(v: string, label: string) { return h("div", { class: "kpi" }, h("b", {}, v), h("span", {}, label)); }

  // ----- Profils -----
  function profils(): HTMLElement[] {
    const list = h("div", { class: "p-list" }, ...app.data.profiles.map((p) => h("div", { class: "p-item" },
      h("span", { style: "width:44px;height:44px;flex:0 0 auto", html: compagnonHTML(p.avatar, p.color) }),
      h("div", { class: "grow" }, h("b", {}, p.name), h("div", { class: "muted" }, `${ageLabel(p.ageMonths)}${premiersPas(p) ? " · Premiers pas" : ""}${p.minutes ? ` · séances de ${p.minutes} min` : ""} · ${p.stickers.length} gommette${p.stickers.length > 1 ? "s" : ""} · profil créé le ${new Date(p.createdAt).toLocaleDateString("fr-FR")}`)),
      h("button", { type: "button", class: "pbtn ghost", onclick: () => editProfile(p) }, "Modifier"),
      h("button", { type: "button", class: "pbtn ghost", title: "La prochaine séance commencera par le grand départ", onclick: (e: Event) => { p.departDone = false; app.save(); (e.currentTarget as HTMLElement).textContent = "Prévu à la prochaine séance"; } }, p.departDone === false ? "Grand départ prévu" : "Refaire le grand départ"),
      h("button", { type: "button", class: "pbtn danger", onclick: () => deleteProfile(p) }, "Supprimer"))));
    const addCard = h("div", { class: "p-card" });
    const showAdd = () => addCard.replaceChildren(h("h2", {}, "Ajouter un enfant"), intakeForm({
      submitLabel: "Créer le profil",
      onSubmit: (i) => { const p = createProfile(i); app.data.profiles.push(p); app.save(); pid = p.id; render(); },
      onCancel: () => addCard.replaceChildren(addBtn),
    }));
    const addBtn = h("button", { type: "button", class: "pbtn", onclick: showAdd }, "Ajouter un enfant");
    addCard.appendChild(addBtn);
    return [h("div", { class: "p-card" }, h("h2", {}, "Enfants"), list), addCard];
  }
  function editProfile(p: Profile) {
    const name = h("input", { type: "text", maxlength: "20", value: p.name, "aria-label": "Prénom" }) as HTMLInputElement;
    const years = h("select", { "aria-label": "Âge en années" }, ...[3, 4, 5, 6, 7, 8].map((y) => h("option", { value: y, selected: y === Math.floor(p.ageMonths / 12) }, `${y} ans`))) as HTMLSelectElement;
    const months = h("select", { "aria-label": "Mois en plus" }, ...Array.from({ length: 12 }, (_, m) => h("option", { value: m, selected: m === p.ageMonths % 12 }, `${m} mois`))) as HTMLSelectElement;
    let color = p.color, avatar = p.avatar ?? COMPAGNONS[0], parcours: Parcours = p.parcours ?? "explorateur", minutes = p.minutes ?? 0;
    const commune = app.data.settings.sessionMinutes;
    const duree = h("div", {});
    const dessinerDuree = () => duree.replaceChildren(field("Durée de ses séances", opts([{ label: `Comme les autres (${commune} min)`, value: 0 }, ...[5, 8, 10, 12, 15, 20].map((n) => ({ label: `${n} min`, value: n }))], minutes, (v) => { minutes = v; })));
    dessinerDuree();
    // en passant à « Premiers pas », huit minutes sont proposées ; le parent garde la main
    const champ = champParcours(parcours, (v) => { parcours = v; if (v === "premiers" && !minutes) { minutes = MINUTES_PREMIERS_PAS; dessinerDuree(); } });
    const cp = choixCompagnon(() => ({ avatar, color }), (a) => { avatar = a; });
    const sw = h("div", { class: "swatches" });
    const drawSw = () => sw.replaceChildren(...COLORS.map((c) => h("button", { type: "button", class: `swatch${c === color ? " on" : ""}`, style: `background:${c}`, "aria-label": `Couleur ${c}`, onclick: () => { color = c; drawSw(); cp.draw(); } })));
    drawSw();
    const s = sheet(screen, h("div", { class: "parent", style: "display:flex;flex-direction:column;gap:14px;text-align:left;min-width:min(80vw,420px)" },
      h("h1", {}, `Modifier le profil`),
      field("Prénom", name), field("Âge", h("div", { class: "p-row" }, years, months)), field("Couleur", sw), field("Compagnon de voyage", cp.el), champ, duree,
      h("div", { class: "p-row" },
        h("button", { type: "button", class: "pbtn", onclick: () => { p.name = name.value.trim() || p.name; p.ageMonths = Number(years.value) * 12 + Number(months.value); p.color = color; p.avatar = avatar;
          if (parcours === "premiers") { if (!premiersPas(p)) p.attendreConsigne = true; p.parcours = "premiers"; } else delete p.parcours;
          if (minutes) p.minutes = minutes; else delete p.minutes;
          app.save(); s.close(); render(); } }, "Enregistrer"),
        h("button", { type: "button", class: "pbtn ghost", onclick: () => s.close() }, "Annuler"))));
  }
  function deleteProfile(p: Profile) {
    const s = sheet(screen, h("div", { class: "parent", style: "display:flex;flex-direction:column;gap:14px;max-width:440px" },
      h("h1", {}, `Supprimer le profil de ${p.name} ?`),
      h("p", { class: "muted" }, "Ses progrès, ses gommettes, ses dessins, ses enregistrements du studio voix et son historique seront effacés de cet appareil. Pensez à copier la sauvegarde avant, si besoin."),
      h("div", { class: "p-row", style: "justify-content:center" },
        h("button", { type: "button", class: "pbtn danger", onclick: () => {
          app.data.profiles = app.data.profiles.filter((x) => x.id !== p.id);
          gallery.clear(p.id);
          voice.oublier(p.id);
          if (app.data.activeId === p.id) app.data.activeId = app.data.profiles[0]?.id ?? null;
          app.save(); s.close();
          if (!app.data.profiles.length) { nav.setup(); return; }
          pid = app.data.activeId; render();
        } }, "Supprimer"),
        h("button", { type: "button", class: "pbtn ghost", onclick: () => s.close() }, "Annuler"))));
  }

  // ----- Réglages -----
  function reglages(p: Profile | null): HTMLElement[] {
    const st = app.data.settings;
    const save = () => app.save();
    const session = h("div", { class: "p-card" }, h("h2", {}, "Séances"),
      field("Durée d'une séance", opts([8, 10, 12, 15, 20].map((n) => ({ label: `${n} min`, value: n })), st.sessionMinutes, (v) => { st.sessionMinutes = v; save(); })),
      ...app.data.profiles.filter((q) => q.minutes).map((q) => h("p", { class: "muted", style: "margin-top:6px" }, `${q.name} a sa propre durée : ${q.minutes} min (Profils › Modifier).`)),
      h("div", { style: "height:12px" }),
      field("Repère : séances par semaine", opts([2, 3, 4, 5, 7].map((n) => ({ label: String(n), value: n })), st.sessionsPerWeek, (v) => { st.sessionsPerWeek = v; save(); })),
      h("div", { style: "height:12px" }),
      field("Astuces pour l'adulte pendant les activités", opts([{ label: "Afficher (mode accompagné)", value: true }, { label: "Masquer", value: false }], st.accompanied, (v) => { st.accompanied = v; save(); })),
      h("p", { class: "muted", style: "margin-top:10px" }, "À la fin d'une séance complète, Plume se repose une heure. Vous pouvez débloquer une nouvelle séance avec votre code."));

    const voices = speech.frenchVoices();
    const sel = h("select", { "aria-label": "Voix de Plume" },
      h("option", { value: "" }, "Automatique (meilleure voix française)"),
      ...voices.map((v) => h("option", { value: v.voiceURI, selected: v.voiceURI === st.voiceURI }, frenchVoiceLabel(v)))) as HTMLSelectElement;
    sel.addEventListener("change", () => { st.voiceURI = sel.value || null; speech.init(st.voiceURI); save(); });
    // Voix naturelle (pack enregistré) ou synthèse de l'iPad ; l'état du pack est affiché en clair.
    const status = h("p", { class: "muted", style: "margin-top:8px", "data-voix-etat": "" });
    const mo = (n: number) => `${Math.max(1, Math.round(n / 1e6))} Mo`;
    const showStatus = () => {
      const ix = natural.index;
      if (st.voix === "appareil") status.textContent = "Plume parle avec la synthèse vocale de l'appareil.";
      else if (natural.state === "prête" && ix) status.textContent = natural.complete
        ? `Voix naturelle prête : ${Object.keys(ix.clips).length} phrases et mots enregistrés (${mo(ix.octets)}), gardés sur l'appareil pour jouer sans Internet. C'est une voix de synthèse (${nomDeVoix(ix.voix)}), générée par ordinateur à l'avance. Les histoires sur mesure et les rares phrases non enregistrées sont lues par la voix de l'appareil.`
        : `Voix naturelle prête, le reste se télécharge (${mo(natural.loadedBytes)} sur ${mo(ix.octets)}). Gardez l'appli ouverte en Wi-Fi quelques minutes la première fois.`;
      else if (natural.state === "chargement") status.textContent = "Chargement de la voix naturelle…";
      else status.textContent = "Voix naturelle indisponible ici (pas encore téléchargée, ou appli ouverte hors de son adresse) : Plume utilise la voix de l'appareil.";
    };
    natural.onchange = () => { if (status.isConnected) showStatus(); };
    showStatus();
    const modeField = field("Voix", opts<VoixMode>([{ label: "Naturelle", value: "naturelle" }, { label: "De l'iPad", value: "appareil" }], st.voix, (v) => {
      st.voix = v; speech.mode = v; save();
      if (v === "naturelle") void natural.init();
      showStatus();
    }));
    // « Écouter Plume » dit aussi comment la phrase est sortie : utile si la voix naturelle reste muette sur un appareil.
    const diag = h("p", { class: "muted", style: "margin-top:8px", "data-voix-diag": "" });
    const listen = async () => {
      sfx.unlock(true);
      diag.textContent = "";
      await speech.say("Bonjour ! Je suis Plume. On part en voyage ?");
      const why = natural.lastError || (natural.state === "prête" ? "" : natural.state === "chargement" ? "pas encore téléchargée" : "indisponible");
      diag.textContent = speech.lastPath === "naturelle" ? "Phrase lue par la voix naturelle. Rien entendu ? Montez le volume de l'appareil."
        : speech.lastPath === "lecteur" ? `Phrase lue par la voix naturelle, avec le lecteur audio de secours${why ? ` (moteur audio : ${why})` : ""}.`
        : speech.lastPath === "appareil" ? (st.voix === "appareil" ? "Phrase lue par la voix de l'appareil." : `Phrase lue par la voix de l'appareil : la voix naturelle n'a pas pu jouer${why ? ` (${why})` : ""}.`)
        : "";
    };
    const voice = h("div", { class: "p-card" }, h("h2", {}, "Voix de Plume"),
      modeField, status,
      h("div", { style: "height:12px" }),
      voices.length ? field("Voix de l'iPad (en secours)", sel) : h("p", { class: "muted" }, "Aucune voix française de l'appareil pour l'instant : seules les phrases enregistrées (voix naturelle) peuvent être dites."),
      h("div", { style: "height:12px" }),
      field("Débit", opts([{ label: "Lent", value: 0.8 }, { label: "Normal", value: 0.9 }, { label: "Rapide", value: 1 }], st.rate, (v) => { st.rate = v; speech.rate = v; save(); })),
      h("div", { class: "p-row", style: "margin-top:12px" }, h("button", { type: "button", class: "pbtn ghost", onclick: listen }, "Écouter Plume")),
      diag,
      h("p", { class: "muted", style: "margin-top:12px" }, "Instruments de « L'orchestre de Kiki » : enregistrements de Versilian Studios (libres de droits, CC0) et sons de FluidR3 GM, de Frank Wen (CC BY 3.0), montés en courtes phrases."));

    const tri = st.tri;
    const triCard = h("div", { class: "p-card" }, h("h2", {}, "Tri des déchets"),
      h("p", { class: "muted", style: "margin-bottom:10px" }, "Le grand tri suit les couleurs nationales : emballages et papiers au bac jaune, verre au bac vert, restes de cuisine au bac marron, le reste au bac gris. Si votre commune fait autrement, adaptez ici (l'application gratuite Guide du tri de Citeo donne les consignes de chez vous)."),
      field("Les papiers", opts<TriSettings["papiers"]>([{ label: "Au bac jaune", value: "jaune" }, { label: "Dans un bac bleu", value: "bleu" }], tri.papiers, (v) => { tri.papiers = v; save(); })),
      h("div", { style: "height:12px" }),
      field("Les restes de cuisine", opts<TriSettings["cuisine"]>([{ label: "Au bac marron", value: "marron" }, { label: "Au composteur", value: "compost" }], tri.cuisine, (v) => { tri.cuisine = v; save(); })),
      h("div", { style: "height:12px" }),
      field("Le verre et le reste", opts<TriSettings["couleurs"]>([{ label: "Verre au bac vert, reste au bac gris", value: "nationales" }, { label: "Verre au bac blanc, reste au bac vert (comme à Paris)", value: "paris" }], tri.couleurs, (v) => { tri.couleurs = v; save(); })));
    const cards = [session, voice, triCard];
    if (p) {
      const chips = h("div", { class: "gchips" });
      const known = h("p", { class: "muted", style: "margin-top:8px" });
      const propose = h("div", { style: "margin-bottom:10px" });
      const draw = () => {
        chips.replaceChildren(...GRAPHEME_ORDER.map((g, i) => h("button", { type: "button", class: `gchip${i < p.knownK ? " on" : ""}`, "aria-pressed": String(i < p.knownK), onclick: () => { reglerConnus(p, i + 1 === p.knownK ? i : i + 1); save(); draw(); } }, g)));
        known.textContent = p.knownK ? `Sons connus : ${GRAPHEME_ORDER.slice(0, p.knownK).join(", ")}.` : "Aucun son sélectionné : l'appli propose d'abord les voyelles.";
        const prop = propositionSon(p, draw);
        propose.replaceChildren(...(prop ? [prop] : []));
      };
      draw();
      cards.push(h("div", { class: "p-card" }, h("h2", {}, `Lecture ${deNom(p.name)}`),
        h("p", { class: "muted", style: "margin-bottom:10px" }, "Les syllabes et les mots proposés n'utilisent que les sons déjà connus. Touchez le dernier son appris (dans l'ordre de la méthode). « Les sons de Mona » apprend les suivants, trois à la fois, et vous propose de les ajouter ici."),
        propose, chips, known));
      // Lot F (retours de l'essai) : un enfant qui répond avant la fin de la question.
      cards.push(h("div", { class: "p-card" }, h("h2", {}, `Écoute ${deNom(p.name)}`),
        field("Toucher une réponse", opts([{ label: "À tout moment", value: false }, { label: "Après la question", value: true }], p.attendreConsigne === true, (v) => { p.attendreConsigne = v; save(); })),
        h("p", { class: "muted", style: "margin-top:10px" }, "« Après la question » : pendant que Plume pose la question, les réponses restent visibles mais pâles, et ne réagissent pas ; elles s'éveillent dès que Plume a fini. Utile si votre enfant répond avant d'avoir tout entendu. Ensuite, il peut réécouter la question (l'oreille) et répondre sans attendre la fin.")));
    }
    const pinCard = h("div", { class: "p-card" }, h("h2", {}, "Code parent"),
      h("p", { class: "muted", style: "margin-bottom:10px" }, "C'est une barrière pour les petites mains, pas un coffre-fort : il est enregistré sur cet appareil."),
      h("button", { type: "button", class: "pbtn ghost", onclick: () => changePin() }, "Changer le code"));
    cards.push(pinCard);
    return [h("div", { class: "p-grid" }, ...cards)];
  }
  // ----- Studio voix -----
  let studioPour: string = COMMUNS;
  function studio(): HTMLElement[] {
    if (studioPour && !app.data.profiles.some((p) => p.id === studioPour)) studioPour = COMMUNS;
    const pour = studioPour, qui = app.data.profiles.find((p) => p.id === pour);
    // Livraison 6, lot 2 : les enregistrements communs, et ceux d'un seul enfant, qui passent avant pour lui
    const choix = h("div", { class: "p-card" }, field("Ces enregistrements sont pour", opts([{ label: "Tous les enfants", value: COMMUNS }, ...app.data.profiles.map((p) => ({ label: p.name, value: p.id }))], pour, (v) => { studioPour = v; render(); })),
      h("p", { class: "muted", style: "margin-top:8px" }, qui ? `${qui.name} entendra ceux-ci à la place des enregistrements communs.` : "Chaque enfant les entend, sauf s'il a le sien pour la même phrase."));
    const intro = h("div", { class: "p-card" }, h("h2", {}, "Votre voix dans Archipel"),
      h("p", { class: "muted" }, "Enregistrez quelques phrases courtes : Archipel les fait entendre de temps en temps, à la place de Plume. Encouragez l'effort plutôt que le talent (« tu as bien cherché » plutôt que « tu es fort »). Les enregistrements restent sur cet appareil et ne sont pas dans la sauvegarde texte."));
    if (!voice.canRecord) {
      return [intro, h("div", { class: "note" }, "Le micro n'est pas disponible ici. Ouvrez Archipel par son icône sur l'iPad (pas depuis la page Claude), puis revenez dans ce studio.")];
    }
    const rows = VOICE_SLOTS.map((slot) => {
      const la = voice.has(slot.id, pour);
      const status = h("span", { class: "muted" }, la ? "Enregistré" : qui && voice.has(slot.id, COMMUNS) ? "Pas encore le sien : l'enregistrement commun est utilisé" : "Pas encore enregistré");
      const rec = h("button", { type: "button", class: "pbtn" }, la ? "Réenregistrer" : "Enregistrer");
      const play = h("button", { type: "button", class: "pbtn ghost", disabled: !la }, "Écouter");
      const del = h("button", { type: "button", class: "pbtn danger", disabled: !la, "aria-label": `Supprimer : ${slot.label}` }, "Supprimer");
      let stopNow: (() => void) | null = null;
      rec.addEventListener("click", async () => {
        if (stopNow) { stopNow(); return; }
        try {
          rec.textContent = "Arrêter";
          status.textContent = "Parlez maintenant… (6 secondes au plus)";
          const data = await voice.record(6000, (stop) => { stopNow = stop; });
          stopNow = null;
          status.textContent = voice.set(slot.id, data, pour) ? "Enregistré" : "Mémoire pleine : enregistrement non gardé";
          render();
        } catch {
          stopNow = null;
          rec.textContent = "Enregistrer";
          status.textContent = "Micro refusé ou indisponible. Autorisez le micro pour cette page dans Safari, puis réessayez.";
        }
      });
      play.addEventListener("click", () => voice.play(slot.id, pour));
      del.addEventListener("click", () => { voice.remove(slot.id, pour); render(); });
      return h("div", { class: "p-item" },
        h("div", { class: "grow" }, h("b", {}, slot.label), h("div", { class: "muted" }, `Idée : « ${slot.idea} »`), status),
        rec, play, del);
    });
    return [intro, choix, h("div", { class: "p-card" }, h("div", { class: "p-list" }, ...rows))];
  }

  function changePin() {
    let first = "";
    let s: { close: () => void } | null = null;
    const pad = pinPad({
      title: "Nouveau code parent", subtitle: "Choisissez 4 chiffres.",
      check: (pin) => {
        if (!first) { first = pin; pad.setSubtitle("Saisissez-le une seconde fois."); pad.reset(); return true; }
        if (pin === first) { app.data.pin = pin; app.save(); s?.close(); return true; }
        first = ""; pad.setSubtitle("Les deux codes ne correspondent pas. Recommencez."); return false;
      },
      onCancel: () => s?.close(),
    });
    s = sheet(screen, pad.el);
  }

  // ----- Données -----
  function donnees(): HTMLElement[] {
    const out = h("textarea", { class: "data", readonly: true, "aria-label": "Sauvegarde au format texte" }) as HTMLTextAreaElement;
    const copied = h("span", { class: "muted" });
    let copieLe = 0;
    try { copieLe = Number(localStorage.getItem(CLES.copie)) || 0; } catch { /* rien */ }
    const derniere = h("p", { class: "muted", "data-derniere-copie": "1", style: "margin-bottom:10px" },
      copieLe ? `Dernière copie : le ${jour(copieLe)}.` : "Aucune copie pour l'instant : une par semaine suffit.");
    const exportCard = h("div", { class: "p-card" }, h("h2", {}, "Sauvegarder"),
      h("p", { class: "muted", style: "margin-bottom:10px" }, "La sauvegarde est un texte : copiez-le dans une note ou un e-mail à vous-même, puis collez-le ici pour restaurer."),
      derniere,
      h("div", { class: "p-row" },
        h("button", { type: "button", class: "pbtn", onclick: async () => {
          out.value = JSON.stringify(app.data);
          out.style.display = "";
          out.select();
          try { await navigator.clipboard.writeText(out.value); copied.textContent = "Copié."; } catch { copied.textContent = "Sélectionnez le texte puis copiez-le."; }
          try { localStorage.setItem(CLES.copie, String(Date.now())); } catch { /* rien */ }
          derniere.textContent = `Dernière copie : aujourd'hui.`;
        } }, "Copier la sauvegarde"), copied),
      out);
    out.style.display = "none";
    const input = h("textarea", { class: "data", placeholder: "Collez ici une sauvegarde…", "aria-label": "Sauvegarde à importer" }) as HTMLTextAreaElement;
    const file = h("input", { type: "file", accept: "application/json,.json,.txt", "aria-label": "Fichier de sauvegarde" }) as HTMLInputElement;
    file.addEventListener("change", async () => { const f = file.files?.[0]; if (f) input.value = await f.text(); });
    const msg = h("p", { class: "muted", style: "min-height:1em" });
    const replaceWith = (d: AppData, what: string) => {
      // Livraison 5 : les dates des deux côtés, pour ne pas écraser des progrès plus récents par une copie ancienne.
      const tNouv = derniereActivite(d), tIci = derniereActivite(app.data);
      const plusAncienne = tIci !== null && (tNouv === null || tNouv < tIci - 60_000);
      const s = sheet(screen, h("div", { class: "parent", style: "display:flex;flex-direction:column;gap:14px;max-width:440px" },
        h("h1", {}, "Remplacer les données actuelles ?"),
        h("p", { class: "muted" }, `${what} contient ${d.profiles.length} profil${d.profiles.length > 1 ? "s" : ""} : ${d.profiles.map((p) => p.name).join(", ")}.`),
        h("p", { class: "muted", "data-dates": "1" }, `Dernière séance : ${tNouv ? `le ${jour(tNouv)}` : "aucune"} dans ${what === "La sauvegarde" ? "la sauvegarde" : "la première version"}, ${tIci ? `le ${jour(tIci)}` : "aucune"} sur cet appareil.`),
        plusAncienne ? h("p", { class: "note", "data-plus-ancienne": "1", style: "margin:0" }, `Attention : ce qui est sur cet appareil est plus récent. En remplaçant, les séances depuis le ${jour(tNouv ?? tIci!)} seront perdues. Copiez d'abord la sauvegarde actuelle (carte « Sauvegarder »).`) : null,
        h("div", { class: "p-row", style: "justify-content:center" },
          h("button", { type: "button", class: "pbtn", onclick: () => {
            const avant = app.data, oldPin = app.data.pin;
            app.data = d; if (!d.pin) d.pin = oldPin;
            if (!app.save()) { app.data = avant; s.close(); msg.textContent = "L'appareil n'a pas pu enregistrer ces données (mémoire pleine ?). Rien n'a été changé."; return; }
            appliquerReglages(d.settings);
            s.close(); pid = d.activeId; render();
          } }, "Remplacer"),
          h("button", { type: "button", class: "pbtn ghost", onclick: () => s.close() }, "Annuler"))));
    };
    const importCard = h("div", { class: "p-card" }, h("h2", {}, "Restaurer"),
      h("p", { class: "muted", style: "margin-bottom:10px" }, "Pour reprendre les progrès de la première version : dans Archipel, espace parent › Données › Copier la sauvegarde, puis collez-la ici."),
      input, h("div", { style: "height:8px" }), file, h("div", { style: "height:10px" }),
      h("div", { class: "p-row" }, h("button", { type: "button", class: "pbtn ghost", onclick: () => {
        const d = lireSauvegarde(input.value);
        if (d === "invalide") { msg.textContent = "Ce texte n'est pas une sauvegarde Archipel valide."; return; }
        if (d === "vide") { msg.textContent = "Aucun profil trouvé dans cette sauvegarde."; return; }
        replaceWith(d, "La sauvegarde");
      } }, "Restaurer cette sauvegarde")), msg);
    // Sur Safari, un ordinateur ou Android, la v1 et la v2 partagent le stockage : on propose de reprendre la v1 directement.
    const v1 = readV1();
    const v1Card = v1 ? h("div", { class: "p-card" }, h("h2", {}, "Reprendre la première version"),
      h("p", { class: "muted", style: "margin-bottom:10px" }, `Archipel (première version) est aussi utilisé sur cet appareil, avec ${v1.profiles.length} profil${v1.profiles.length > 1 ? "s" : ""} : ${v1.profiles.map((p) => p.name).join(", ")}${derniereActivite(v1) ? ` (dernière séance le ${jour(derniereActivite(v1)!)})` : ""}. Ses progrès peuvent être repris ici ; la première version n'est pas modifiée.`),
      h("button", { type: "button", class: "pbtn", onclick: () => replaceWith(v1, "La première version") }, "Reprendre ces progrès")) : null;
    const resetCard = h("div", { class: "p-card" }, h("h2", {}, "Tout effacer"),
      h("p", { class: "muted", style: "margin-bottom:10px" }, "Supprime de cet appareil les profils, les progrès, les dessins, les enregistrements du studio voix, la clé des histoires, les réglages et le code parent. La première version, si elle est là, n'est pas touchée."),
      h("button", { type: "button", class: "pbtn danger", onclick: () => {
        const s = sheet(screen, h("div", { class: "parent", style: "display:flex;flex-direction:column;gap:14px;max-width:420px" },
          h("h1", {}, "Tout effacer ?"), h("p", { class: "muted" }, "Cette action est définitive."),
          h("div", { class: "p-row", style: "justify-content:center" },
            h("button", { type: "button", class: "pbtn danger", onclick: () => { toutEffacer(); s.close(); nav.setup(); } }, "Oui, tout effacer"),
            h("button", { type: "button", class: "pbtn ghost", onclick: () => s.close() }, "Annuler"))));
      } }, "Tout effacer"));
    const privacy = h("div", { class: "note" },
      "Où sont les données ? Uniquement sur cet appareil, dans le stockage du navigateur. Aucun compte, aucune mesure d'audience. ",
      "Seule exception : quand vous demandez une histoire, la demande (thème, héros, sons connus, sans le prénom) part chez Anthropic avec votre clé. ",
      "La sauvegarde contient les progrès et les histoires, mais pas les dessins (gardés sur l'appareil) ni la clé API. ",
      "Dans la version d'essai ouverte depuis Claude, ce stockage peut être vidé par le navigateur : copiez une sauvegarde de temps en temps.");
    const drawCards = app.data.profiles.map((p) => {
      const n = gallery.list(p.id).length;
      return h("div", { class: "p-item" }, h("div", { class: "grow" }, h("b", {}, `Dessins de ${p.name}`), h("div", { class: "muted" }, `${n} dessin${n > 1 ? "s" : ""} gardé${n > 1 ? "s" : ""} (les 12 derniers)`)),
        n ? h("button", { type: "button", class: "pbtn danger", onclick: () => { if (confirm(`Effacer les dessins de ${p.name} ?`)) { gallery.clear(p.id); render(); } } }, "Effacer") : null);
    });
    const drawCard = h("div", { class: "p-card" }, h("h2", {}, "Galerie de dessins"), h("div", { class: "p-list" }, ...drawCards));
    const warn = storageFailed() ? h("div", { class: "note", style: "background:#FDECEA;border-color:#F4B4AE" }, "Attention : l'enregistrement échoue sur cet appareil (navigation privée ou stockage plein). Les progrès seront perdus à la fermeture.") : null;
    return [privacy, ...(warn ? [warn] : []), ...(v1Card ? [v1Card] : []), h("div", { class: "p-grid" }, exportCard, importCard), drawCard, resetCard];
  }
}
