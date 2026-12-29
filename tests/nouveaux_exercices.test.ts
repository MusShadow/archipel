// Livraison 6, lot 7 : de nouveaux exercices pour les sortes qui en avaient trop peu (l'émotion cachée, « moins de déchets », ce qui ne
// va dans aucune poubelle, les bons gestes, comparer deux objets, les sauts de 2 en 2, la lave). Avant, le même exercice revenait une
// partie sur deux environ.
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
setDefaultTimeout(30000); // des milliers d'exercices tirés : plus de cinq secondes sur une machine lente
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);
const { ACTIVITIES } = await import("../src/activities");
const { freshItem, identityOf, memoireExercices } = await import("../src/host");
const { applyEvidence, makeRng, pCorrect } = await import("../src/core");
const { image } = await import("../src/design/dessins");
const { imageImagier } = await import("../src/imagier");
const { PAIRES, OBJETS, voiceLines: phrasesFlotte } = await import("../src/activities/flotte");
const { FART, TAILLE } = await import("../src/activities/flotte_art");
const { DEUX_EN_DEUX, voiceLines: phrasesNenuphars } = await import("../src/activities/nenuphars");
const { _theatreData } = await import("../src/activities/theatre");
const { _dechetsData } = await import("../src/activities/dechets");
const { _goutteData } = await import("../src/activities/goutte");
const { LAVE_Q } = await import("../src/activities/volcan");

type It = { kind: string } & Record<string, any>;
const mod = (id: string) => ACTIVITIES.find((m) => m.id === id) as any;
const profil = (id: string, n = 12, theta = n ? 1 : -0.5) => ({ name: "Lou", vus: {}, skills: Object.fromEntries(mod(id).skills.map((s: string) => [s, { n, theta, streak: 1, forms: [], nextReview: 0, firstSeen: 1, lastSeen: 1 }])), knownK: 40, readingK: 40, stairs: {} }) as any;
const ctx = (p: any, g: number) => ({ profile: p, rng: makeRng(g), known: new Set("aiou"), now: 1 }) as any;
// la sorte, son activité, son niveau, et combien d'exercices différents elle a au moins (pour un enfant à l'aise)
const AISE = 2.5;
const SORTES: [string, number, string, number][] = [["theatre", 5, "cachee", 13], ["dechets", 6, "moins", 14], ["dechets", 5, "ailleurs", 14], ["goutte", 6, "geste", 14], ["flotte", 3, "comparer", 14], ["nenuphars", 5, "bonds", 25], ["volcan", 3, "lave", 16]];

describe("assez d'exercices différents", () => {
  test("chaque sorte complétée en a au moins une douzaine", () => {
    for (const [id, niveau, sorte, mini] of SORTES) {
      const vus = new Set<string>(), p = profil(id, 12, AISE);
      for (let g = 1; g <= 1500; g++) { const it = mod(id).generate(niveau, ctx(p, g)) as It; if (it.kind === sorte) vus.add(identityOf(mod(id), it as never)); }
      expect([id, sorte, vus.size >= mini, vus.size]).toEqual([id, sorte, true, vus.size]);
    }
  });
  test("une partie par jour : le même exercice ne revient plus qu'après trois parties au moins, en moyenne", () => {
    for (const [id, niveau, sorte] of SORTES) {
      const p = profil(id, 12, AISE), derniere = new Map<string, number>(), ecarts: number[] = [], m = mod(id);
      for (let k = 0; k < 70; k++) {
        const seen: Record<string, number> = {}, debut = Date.now(), retenir = memoireExercices(p, id, seen), c = ctx(p, k * 7919 + niveau);
        for (let i = 0; i < (m.items ?? 5); i++) { const it = freshItem(m, niveau, c, seen, 80, debut) as unknown as It, cle = identityOf(m, it as never); if (it.kind !== sorte) continue; if (derniere.has(cle) && k >= 12) ecarts.push(k - derniere.get(cle)!); derniere.set(cle, k); }
        retenir(); const v = p.vus[id]; for (const e of Object.keys(v)) v[e] = Math.min(v[e], debut) - 86400000;
      }
      const moyenne = ecarts.reduce((a, b) => a + b, 0) / ecarts.length;
      expect([id, sorte, moyenne >= 3]).toEqual([id, sorte, true]);
    }
  });
});

describe("le théâtre : l'émotion cachée", () => {
  const FEM = new Set(["mona", "kiki", "plume"]);
  test("chaque histoire demande ce qu'il ressent dans son cœur, sans nommer l'émotion, et une seule réponse se défend", () => {
    const mots: Record<string, RegExp> = { triste: /trist/i, peur: /\ba peur\b|avoir peur/i, colere: /colère/i, decu: /déçu/i };
    for (const c of _theatreData.CACHEES) {
      expect([c.jeu, c.s.endsWith(`ans son cœur, comment se sent-${FEM.has(c.who) ? "elle" : "il"} ?`)]).toEqual([c.jeu, true]);
      expect([c.jeu, c.not.length, c.not.includes(c.emo), c.not.includes("joie")]).toEqual([c.jeu, 2, false, true]);
      // triste et déçu se ressemblent trop pour être proposés ensemble
      expect([c.jeu, [c.emo, ...c.not].filter((e) => e === "triste" || e === "decu").length <= 1]).toEqual([c.jeu, true]);
      if (c.jeu !== "cache-noir") expect([c.jeu, mots[c.emo].test(c.s.replace("même pas peur", ""))]).toEqual([c.jeu, false]);
    }
    expect(new Set(_theatreData.CACHEES.map((c) => c.s)).size).toBe(_theatreData.CACHEES.length);
  });
  test("les quatre émotions cachées y sont, aucune ne domine", () => {
    const n: Record<string, number> = {}; for (const c of _theatreData.CACHEES) n[c.emo] = (n[c.emo] ?? 0) + 1;
    expect(Object.keys(n).sort()).toEqual(["colere", "decu", "peur", "triste"]);
    for (const e of Object.keys(n)) expect([e, n[e] >= 2 && n[e] <= 5]).toEqual([e, true]);
  });
});

describe("les images et les réponses", () => {
  const dessin = (dossier: string, art: string) => !!image(`${dossier}/${art}`) || !!image(`tri/${art}`) || !!imageImagier(art) || art.startsWith("bac_") || !!image(`goutte/${art}`);
  test("chaque réponse et chaque scène nouvelle a son dessin", () => {
    const manque: string[] = [];
    const voir = (dossier: string, art: string) => { if (!dessin(dossier, art)) manque.push(`${dossier}/${art}`); };
    for (const q of _dechetsData.MOINS_Q) { voir("dechets", q.good); voir("dechets", q.bad); }
    for (const q of _dechetsData.AILLEURS_Q) { voir("dechets", q.obj); voir("dechets", q.place); for (const o of q.others) voir("dechets", o); }
    for (const q of _goutteData.GESTES_Q) { voir("goutte", q.scene); for (const o of Object.values(q.opts)) voir("goutte", o.art); }
    for (const q of LAVE_Q) { if (q.scene) voir("volcan", q.scene); for (const o of Object.values(q.opts)) voir("volcan", o.art); }
    for (const p of PAIRES) for (const o of [p.a, p.b]) voir("flotte", o.e);
    for (const c of _theatreData.CACHEES) voir("theatre", c.e);
    expect(manque).toEqual([]);
  });
  test("deux réponses d'une question ne montrent pas la même image, et la bonne est parmi elles", () => {
    for (const q of [..._goutteData.GESTES_Q, ...LAVE_Q]) {
      expect([q.id, Object.keys(q.opts).includes(q.target)]).toEqual([q.id, true]);
      expect([q.id, new Set(Object.values(q.opts).map((o) => o.art)).size]).toEqual([q.id, Object.keys(q.opts).length]);
      // une explication pour chaque réponse fausse, et aucune pour la bonne
      expect([q.id, Object.keys(q.retry).sort()]).toEqual([q.id, Object.keys(q.opts).filter((k) => k !== q.target).sort()]);
    }
  });
  test("ce qui ne va dans aucune poubelle : l'autre bon endroit n'est jamais proposé comme une erreur", () => {
    // les magasins reprennent aussi les télés ; la déchetterie prend aussi les ampoules et les petits appareils
    const aussi: Record<string, string[]> = { "📺": ["magasin", "magasin_elec"], ampoule_led: ["dechetterie", "magasin"], "📱": ["dechetterie", "magasin"], grille_pain: ["dechetterie", "magasin"], piles: ["dechetterie", "magasin_elec"], peinture: ["magasin"], souliers: ["magasin"] };
    for (const q of _dechetsData.AILLEURS_Q) {
      expect([q.obj, q.others.includes(q.place), new Set(q.others).size]).toEqual([q.obj, false, 2]);
      for (const x of aussi[q.obj] ?? []) expect([q.obj, q.others.includes(x)]).toEqual([q.obj, false]);
    }
  });
});

// Chaque question a été relue avec sa source (README, « Lot 7, 1re partie ») : l'image, la bonne réponse, puis les fausses. Ce tableau est
// écrit à la main, exprès : une réponse échangée, une étiquette sur la mauvaise image ou une scène d'une autre question ne passe pas.
describe("les réponses, relues une à une", () => {
  const dire = (o: { art: string; label: string }) => `${o.art}=${o.label}`;
  const ligne = (q: { id: string; scene?: string; target: string; opts: Record<string, { art: string; label: string }> }) =>
    [q.id, q.scene ?? "", dire(q.opts[q.target]), ...Object.keys(q.opts).filter((k) => k !== q.target).map((k) => dire(q.opts[k]))];
  test("les bons gestes avec l'eau", () => {
    expect(_goutteData.GESTES_Q.map(ligne)).toEqual([
      ["lingette", "lingette", "🗑️=La poubelle", "🚽=Les toilettes", "bacjaune=Le bac jaune"],
      ["toilettes", "🚽", "🧻=Le papier toilette", "lingette=La lingette", "cotontige=Le coton-tige"],
      ["dents", "🪥", "robinet_ferme=Je le ferme", "robinet_ouvert=Je le laisse couler"],
      ["douche", "🧼", "🚿=Une douche rapide", "🛁=Un grand bain"],
      ["fuite", "robinet_goutte", "🔧=On le répare", "robinet_goutte=On le laisse goutter"],
      ["arroser", "🌻", "soir=Le soir", "midi=À midi, en plein soleil"],
      ["pluie", "🪴", "tonneau=Avec l'eau de pluie", "tuyau=Avec le tuyau"],
      ["legumes", "bassine", "arroser=Arroser les plantes", "evier=La vider dans l'évier"],
      ["plage", "🏖️", "🗑️=La poubelle", "plage_papier=Je le laisse sur le sable"],
      ["huile", "frites", "bouteille_huile=Dans une bouteille", "evier=Dans l'évier", "🚽=Dans les toilettes"],
      ["chasse", "🚽", "bouton_petit=Le petit bouton", "bouton_grand=Le grand bouton"],
      ["vaisselle", "🍽️", "lave_plein=Quand il est plein", "lave_vide=Quand il est presque vide"],
      ["savon", "🧼", "robinet_ferme=Je le ferme", "robinet_ouvert=Je le laisse couler"],
      ["rue", "🧃", "🗑️=Dans une poubelle", "grille_rue=Dans la grille"],
    ]);
  });
  test("la lave", () => {
    expect(LAVE_Q.map(ligne)).toEqual([
      ["chaude", "eruption", "lave=Très chaude", "🧊=Froide"],
      ["coule", "eruption", "lave=Elle coule", "🪨=Elle est dure", "☁️=Elle s'envole"],
      ["refroidit", "coulee", "pierre=De la pierre", "💧=De l'eau", "fumee=De la fumée"],
      ["chaud", "", "lave=La lave", "four=Le four", "🛁=L'eau du bain"],
      ["ponce", "ponce", "flotte_ponce=Elle flotte", "coule_ponce=Elle coule"],
      ["sable", "", "sable_noir=Noir", "sable_dore=Doré"],
      ["brille", "lave", "🔥=Elle est très chaude", "🔋=Elle a des piles", "💧=Elle est mouillée"],
      ["lente", "coulee", "🍯=Lentement, comme du miel", "🚀=Très vite, comme une fusée"],
      ["cote", "lave_deux", "lave=Du côté rouge", "pierre=Du côté noir"],
      ["croute", "coulee", "lave_dessus=Sur le dessus", "lave_dedans=Au milieu"],
      ["tunnel", "", "tunnel_lave=Un tunnel", "endormi_lac=Un lac", "fumee=De la fumée"],
      ["coussins", "lave_coussins", "coussin=À des coussins", "⭐=À des étoiles", "🖍️=À des crayons"],
      ["cordes", "lave_cordee", "corde=À des cordes", "🧱=À des briques", "🎈=À des ballons"],
      ["verre", "obsidienne", "vitre=Comme du verre", "🍞=Comme du pain", "🧶=Comme de la laine"],
      ["orgues", "orgues", "boite_crayons=À des crayons rangés", "☁️=À des nuages", "roue=À des roues"],
      ["vapeur", "lave_mer", "nuage_vapeur=De la vapeur", "❄️=De la neige", "🪶=Des plumes"],
    ]);
  });
  test("ce qui ne va dans aucune poubelle : l'objet, son nom, où il va, et ce qui est faux", () => {
    expect(_dechetsData.AILLEURS_Q.map((q) => [q.obj, q.label, q.place, ...q.others])).toEqual([
      ["piles", "Piles usées", "magasin", "pharmacie", "bac_reste"],
      ["medicaments", "Vieux médicaments", "pharmacie", "magasin", "bac_reste"],
      ["vetements", "Habits trop petits", "borne_textile", "pharmacie", "bac_jaune"],
      ["chaise_cassee", "Chaise cassée", "dechetterie", "borne_textile", "bac_reste"],
      ["branches", "Grosses branches", "dechetterie", "pharmacie", "bac_jaune"],
      ["peinture", "Pot de peinture", "dechetterie", "pharmacie", "bac_reste"],
      ["ampoule_led", "Vieille ampoule", "magasin_elec", "pharmacie", "bac_verre"],
      ["grille_pain", "Grille-pain cassé", "magasin_elec", "borne_textile", "bac_reste"],
      ["souliers", "Chaussures trop petites", "borne_textile", "magasin_elec", "bac_reste"],
      ["matelas", "Vieux matelas", "dechetterie", "borne_textile", "bac_jaune"],
      ["📺", "Vieille télé", "dechetterie", "pharmacie", "bac_reste"],
      ["huile", "Huile de friture", "dechetterie", "pharmacie", "bac_jaune"],
      ["drap", "Drap troué", "borne_textile", "pharmacie", "bac_jaune"],
      ["📱", "Téléphone cassé", "magasin_elec", "borne_textile", "bac_reste"],
    ]);
  });
  test("moins de déchets : la bonne idée, puis l'autre", () => {
    expect(_dechetsData.MOINS_Q.map((q) => [`${q.good}=${q.labels[0]}`, `${q.bad}=${q.labels[1]}`])).toEqual([
      ["gourde=Gourde", "bouteille=Bouteille en plastique"],
      ["sac_tissu=Sac en tissu", "sac_plastique=Sac en plastique"],
      ["reparer=Le réparer", "jeter_jouet=Le jeter"],
      ["donner=Les donner", "jeter_habits=Les jeter"],
      ["boite_gouter=Boîte à goûter", "paquets=Petits paquets"],
      ["carafe=Eau du robinet", "bouteilles_eau=Bouteilles d'eau"],
      ["feuille_dos=Au dos de la feuille", "feuille_neuve=Sur une feuille neuve"],
      ["assiette_peu=Un petit peu", "assiette_trop=Une montagne"],
      ["serviette_tissu=Serviette en tissu", "serviettes_papier=Serviettes en papier"],
      ["pommes_vrac=Sans emballage", "pommes_barquette=Dans du plastique"],
      ["fusee_carton=Une fusée", "jeter_carton=À la poubelle"],
      ["verres=Verres à laver", "gobelets=Gobelets à jeter"],
      ["cadeau_tissu=Dans un tissu", "🎁=Dans du papier"],
      ["piles_recharge=Elles se rechargent", "piles=Elles servent une fois"],
    ]);
    // quand les deux pourraient se défendre, la question dit pourquoi on choisit
    for (const q of _dechetsData.MOINS_Q.filter((q) => ["feuille_dos", "fusee_carton", "assiette_peu", "verres", "cadeau_tissu", "piles_recharge"].includes(q.good))) expect([q.good, /moins de déchets|ne rien jeter/.test(q.prompt)]).toEqual([q.good, true]);
  });
  test("comparer : ce qui flotte, ce qui coule, et où regarder", () => {
    expect(PAIRES.map((p) => [`${p.a.e}=${p.a.nom}`, `${p.b.e}=${p.b.nom}`, p.aide ?? ""])).toEqual([
      ["🪵=la grosse bûche", "🪨=le petit caillou", ""],
      ["⛵=la pâte à modeler en forme de bateau", "🟤=la pâte à modeler en boule", "C'est la même pâte à modeler. Regarde bien sa forme."],
      ["🍎=la grosse pomme", "🍇=le petit grain de raisin", ""],
      ["🚢=le grand bateau en métal", "🔑=la petite clé en métal", ""],
      ["🪣=le seau vide", "seau_cailloux=le seau plein de cailloux", "C'est le même seau. Regarde bien ce qu'il y a dedans."],
      ["cuillere_bois=la cuillère en bois", "🥄=la cuillère en métal", "Ce sont deux cuillères. Regarde bien en quoi elles sont faites."],
      ["balle_tennis=la balle de tennis", "petanque=la boule de pétanque", "Elles ont presque la même taille. Dans ta main, laquelle est la plus lourde ?"],
      ["🍊=l'orange avec sa peau", "orange_pelee=l'orange sans sa peau", "C'est la même orange. Dans sa peau, il y a plein de petites bulles d'air."],
      ["🍎=la pomme", "🥔=la pomme de terre", "Elles ont presque la même taille. Dans ta main, laquelle est la plus lourde ?"],
      ["🍌=la banane", "🥕=la carotte", "Là, c'est difficile à deviner ! Choisis, puis regarde bien dans l'eau."],
      ["pasteque=la grosse pastèque", "🐚=le petit coquillage", ""],
      ["🧊=le gros morceau de glace", "🪙=la petite pièce", ""],
      ["🏐=le gros ballon", "💍=la petite bague", ""],
      ["🛟=la bouée", "⚓=l'ancre", "À quoi sert une bouée ? Et à quoi sert une ancre ?"],
    ]);
    // sans aide à elle, la paire oppose un grand qui flotte et un petit qui coule : c'est ce que dit l'aide commune
    for (const p of PAIRES) expect([p.a.nom, !p.aide]).toEqual([p.a.nom, (p.a.s ?? 1) > 1 && (p.b.s ?? 1) < 1]);
  });
  test("l'émotion cachée : l'histoire, le personnage, l'émotion, et les deux fausses", () => {
    expect(_theatreData.CACHEES.map((c) => [c.jeu, c.who, c.e, c.emo, ...c.not])).toEqual([
      ["cache-chaussettes", "mona", "🧦", "decu", "joie", "peur"],
      ["cache-noir", "basile", "🌙", "peur", "joie", "colere"],
      ["cache-jeu", "kiki", "🎲", "decu", "joie", "peur"],
      ["cache-vaccin", "rico", "💉", "peur", "joie", "colere"],
      ["cache-anniversaire", "octave", "🎂", "triste", "joie", "surprise"],
      ["cache-bebe", "pico", "🧺", "triste", "joie", "surprise"],
      ["cache-chanson", "mona", "🎤", "peur", "joie", "colere"],
      ["cache-gateau", "basile", "🧁", "colere", "joie", "peur"],
      ["cache-maman", "kiki", "🚗", "triste", "joie", "surprise"],
      ["cache-toboggan", "rico", "🛝", "peur", "joie", "colere"],
      ["cache-telephone", "octave", "☎️", "decu", "joie", "peur"],
      ["cache-dessin", "plume", "🖼️", "triste", "joie", "surprise"],
      ["cache-tour", "pico", "🛝", "colere", "joie", "peur"],
    ]);
  });
});

describe("chaque activité dit la vraie sorte de ses exercices", () => {
  test("les chants et la lecture : plusieurs sortes, pas une seule (sinon la règle qui garde sa place à chacune ne fait plus rien)", () => {
    const sortes = (id: string) => { const l = new Set<string>(), p = profil(id); for (let n = 1; n <= mod(id).maxLevel; n++) for (let g = 1; g <= 250; g++) l.add(mod(id).sorte(mod(id).generate(n, ctx(p, g)))); return [...l].sort(); };
    expect(sortes("chants")).toEqual(["debut", "frappe", "rime", "son"]);
    expect(sortes("lis")).toEqual(["dans", "groupe", "mot", "nombre", "sous", "sur"]);
    expect(sortes("nenuphars")).toEqual(["bonds", "manque", "moins", "plus", "repere"]);
    expect(sortes("flotte")).toEqual(["comparer", "predire"]);
  });
});

describe("la voix des nouvelles phrases", () => {
  const corrections: [string, string][] = JSON.parse(readFileSync(join(import.meta.dir, "../voix/prononciation.json"), "utf8")).corrections;
  // (les remplacements sont écrits pour Python : « \\1 » ; en JavaScript, « $1 »)
  const pourLaVoix = (s: string) => { for (const [a, b] of corrections) s = s.replace(new RegExp(a, "gi"), b.replace(/\\(\d)/g, "$$$1")); return s; };
  test("ce que la voix disait mal s'écrit autrement pour elle", () => {
    expect(pourLaVoix("La balle de tennis.")).toBe("La balle de tennisse.");
    expect(pourLaVoix("À quoi ressemblent-elles ?")).toBe("À quoi ressemble-t-elles ?");
    expect(pourLaVoix("Triste et déçu se ressemblent un peu.")).toBe("Triste et déçu se ressemble un peu.");
    expect(pourLaVoix("Et maintenant, assieds-toi !")).toBe("Et maintenant, assié-toi !");
  });
  test("l'inventaire demande leurs phrases à toutes les activités qui en donnent la liste", async () => {
    const src = readFileSync(join(import.meta.dir, "../scripts/voix/inventaire.ts"), "utf8");
    for (const m of ACTIVITIES) if (typeof ((await import(`../src/activities/${m.id}`)) as { voiceLines?: unknown }).voiceLines === "function") expect([m.id, src.includes(`"${m.id}"`) || src.includes(`activities/${m.id}"`)]).toEqual([m.id, true]);
  });
  test("chaque phrase nouvelle a été demandée à la voix", () => {
    // (dite seule, ou dans une phrase plus longue : « Oui ! … », « C'est celle qui brille. … »)
    const dites = (JSON.parse(readFileSync(join(import.meta.dir, "../voix/inventaire.json"), "utf8")) as { text: string }[]).map((x) => x.text).join("\n");
    const phrases = [..._goutteData.GESTES_Q, ...LAVE_Q].flatMap((q) => [q.prompt, q.clue, q.why, ...Object.values(q.retry)]);
    phrases.push(..._dechetsData.AILLEURS_Q.flatMap((q) => [q.prompt, q.clue, q.why, q.bin]), ..._dechetsData.MOINS_Q.flatMap((q) => [q.prompt, q.clue, q.why, q.retry]));
    phrases.push(...PAIRES.flatMap((p) => (p.aide ? [p.aide, p.why] : [p.why])), ..._theatreData.CACHEES.map((c) => c.s), ...phrasesNenuphars().map((x) => x.text), ...phrasesFlotte().map((x) => x.text));
    expect(phrases.filter((t) => !dites.includes(t))).toEqual([]);
  });
});

describe("flotte ou coule : comparer deux objets", () => {
  const comparer = () => { const l: It[] = [], p = profil("flotte"); for (let g = 1; g <= 500; g++) { const it = mod("flotte").generate(3, ctx(p, g)) as It; if (it.kind === "comparer") l.push(it); } return l; };
  withDom("la bonne réponse est celui qui flotte ; l'explication et l'aide sont celles de ces deux-là", () => {
    const l = comparer(); expect(new Set(l.map((it) => it.target)).size).toBeGreaterThan(9);
    for (const it of l) {
      const flotte = it.objs.filter((o: { flotte: boolean }) => o.flotte), paire = PAIRES.find((p) => p.a.nom === flotte[0].nom)!;
      expect([flotte.length, it.target, it.why, [...it.choices].sort()]).toEqual([1, flotte[0].e, paire.why, [paire.a.e, paire.b.e].sort()]);
      expect(it.objs.some((o: { nom: string }) => o.nom === paire.b.nom)).toBe(true);
      expect(mod("flotte").hint(it, 2, { stage: document.createElement("div") })).toBe(paire.aide ?? "Attention, ce n'est pas forcément le plus petit qui flotte !");
    }
  });
  withDom("à l'écran : le dessin de chaque objet, jamais son nom de fichier ; une erreur dit « touche ce qui flotte »", async () => {
    for (const it of [...new Map(comparer().map((x) => [x.target, x])).values()]) {
      const stage = document.createElement("div"), dit: string[] = []; document.body.appendChild(stage);
      mod("flotte").render(it, { stage, answer: (ok: boolean, _b: unknown, phrase?: string) => { if (!ok) dit.push(phrase ?? ""); }, say: async () => {} });
      const cartes = Array.from(stage.querySelectorAll<HTMLElement>(".card")); expect(cartes.length).toBe(2);
      for (const c of cartes) { const o = it.objs.find((x: { e: string }) => x.e === c.dataset.t); expect([o.nom, c.querySelector(".lab")!.textContent]).toEqual([o.nom, o.nom]); const vu = c.querySelector(".emo")!; expect([o.e, vu.textContent!.trim() === "" ? !!vu.querySelector("img, svg") : vu.textContent === o.e && !!imageImagier(o.e)]).toEqual([o.e, true]); }
      expect(stage.querySelectorAll(".fobj").length).toBe(2);
      stage.remove();
    }
    const { voiceLines } = await import("../src/activities/flotte"), erreurs = voiceLines().filter((x) => x.fam === "flotte:erreur").map((x) => x.text);
    for (const p of PAIRES) expect(erreurs.filter((e) => e.includes(p.why) && e.startsWith("Surprise ! "))).toEqual([`Surprise ! ${p.why} Touche ce qui flotte.`]);
  });
  test("un dessin a la taille de l'objet d'à côté : aucun n'est resté sans sa taille", () => { expect(Object.keys(TAILLE).sort()).toEqual(Object.keys(FART).sort()); for (const [k, v] of Object.entries(TAILLE)) expect([k, v >= 1 && v <= 1.5]).toEqual([k, true]); });
  test("un seul des deux flotte, et c'est ce que dit déjà le bassin quand l'objet y est seul", () => {
    const seul = new Map(OBJETS.map((o) => [o.e, o.flotte]));
    for (const p of PAIRES) {
      expect([p.a.nom, p.a.flotte, p.b.nom, p.b.flotte]).toEqual([p.a.nom, true, p.b.nom, false]);
      for (const o of [p.a, p.b]) if (seul.has(o.e)) expect([o.nom, o.flotte]).toEqual([o.nom, seul.get(o.e)!]);
    }
  });
  test("« Laquelle » quand les deux sont au féminin, « Lequel » sinon", () => {
    const q = phrasesFlotte().map((x) => x.text).filter((t) => / va flotter : /.test(t));
    expect(q).toContain("Laquelle va flotter : la pomme, ou la pomme de terre ?");
    expect(q).toContain("Laquelle va flotter : l'orange sans sa peau, ou l'orange avec sa peau ?");
    expect(q).toContain("Laquelle va flotter : la bouée, ou l'ancre ?");
    expect(q).toContain("Lequel va flotter : le seau vide, ou le seau plein de cailloux ?");
    expect(q).toContain("Lequel va flotter : la grosse bûche, ou le petit caillou ?");
    for (const t of q) { const [a, b] = t.replace(/^.* : | \?$/g, "").split(", ou "), f = (x: string) => /^(la |l'orange|l'ancre)/.test(x); expect([t, t.startsWith("Laquelle")]).toEqual([t, f(a) && f(b)]); }
  });
});

describe("les nénuphars : sauter de 2 en 2", () => {
  withDom("toutes les arrivées sont sur l'étang, dans les deux sens, et l'aide 2 ne la donne jamais", () => {
    expect(DEUX_EN_DEUX.length).toBe(30);
    for (const b of DEUX_EN_DEUX) { const fin = b.start + b.stride * b.steps; expect([b, fin >= 0 && fin <= 10]).toEqual([b, true]); }
    for (const b of DEUX_EN_DEUX) {
      const it = { kind: "bonds", ...b, target: b.start + b.stride * b.steps } as never;
      const aide = mod("nenuphars").hint(it, 2, { stage: document.createElement("div") }) as string;
      expect([aide, aide.match(/\d+/g)!.slice(3).map(Number).includes(b.start + b.stride * b.steps)]).toEqual([aide, false]);
      expect([aide, aide.startsWith("De 2 en 2 : ")]).toEqual([aide, true]);
    }
  });
  test("au début depuis le 0, le 1 ou le 2 ; d'ailleurs, puis en reculant, seulement quand l'enfant en réussit assez", () => {
    const sens = (n: number, theta?: number) => { const p = profil("nenuphars", n, theta), l: It[] = []; for (let g = 1; g <= 500; g++) { const it = mod("nenuphars").generate(5, ctx(p, g)) as It; if (it.kind === "bonds") l.push(it); } return l; };
    const debut = (l: It[]) => l.every((b) => b.stride === 2 && b.start <= 2), loin = (l: It[]) => l.some((b) => b.stride === 2 && b.start > 2), arriere = (l: It[]) => l.some((b) => b.stride === -2);
    for (const l of [sens(0), sens(3, 4), sens(12, 0), sens(40, 1.2)]) { expect(debut(l)).toBe(true); expect(new Set(l.map((b) => `${b.start}:${b.steps}`)).size).toBe(9); }
    for (const l of [sens(5, 1.4), sens(9, 4), sens(40, 1.9)]) expect([loin(l), arriere(l)]).toEqual([true, false]);
    const aise = sens(12, 2.1); expect([loin(aise), arriere(aise), aise.some((b) => b.start <= 2)]).toEqual([true, true, true]);
    // plus c'est dur, plus le moteur le sait
    for (const b of aise) expect([b.stride, b.start, b.difficulty]).toEqual([b.stride, b.start, b.stride < 0 ? 2 : b.start === 0 ? 1.3 : 1.6]);
  });
  test("un enfant qui n'en réussit que quatre sur dix reste aux sauts du début ; celui qui en réussit neuf en découvre d'autres", () => {
    // le vrai moteur, avec les vrais exercices : la réussite dépend de la difficulté, comme dans le modèle
    const suivre = (reussite: number) => { let loin = 0, tot = 0; const g = 1 / 11, q = (reussite - g) / (1 - g), vrai = 1.3 + Math.log(q / (1 - q));
      for (let enfant = 1; enfant <= 60; enfant++) { const p = profil("nenuphars", 0, -1), r = makeRng(enfant * 7919); for (let k = 0; k < 90; k++) { const it = mod("nenuphars").generate(5, { ...ctx(p, enfant * 1000 + k) }) as It; if (it.kind !== "bonds") continue;
        if (k > 40) { tot++; if (it.stride < 0 || it.start > 2) loin++; }
        p.skills["NUM.LIGNE.BONDS"] = applyEvidence(p.skills["NUM.LIGNE.BONDS"], { skill: "NUM.LIGNE.BONDS", correct: r.next() < pCorrect(vrai, it.difficulty, g), hints: 0, guess: g, difficulty: it.difficulty, form: "image" }, 1 + k * 3600000); } }
      return loin / tot; };
    expect(suivre(0.4)).toBeLessThan(0.05); expect(suivre(0.9)).toBeGreaterThan(0.6);
  });
  withDom("les aides 2 et 3 suivent la vraie suite, en avançant et en reculant ; l'aide 4 montre l'arrivée", () => {
    for (const b of DEUX_EN_DEUX) {
      const it = { kind: "bonds", ...b, target: b.start + b.stride * b.steps, prompt: "" } as never, suite = Array.from({ length: b.steps + 1 }, (_, i) => b.start + i * b.stride);
      expect(mod("nenuphars").hint(it, 2, { stage: document.createElement("div") })).toBe(`De 2 en 2 : ${suite.slice(0, Math.min(3, b.steps)).join(", ")}…`);
      for (const [aide, attendu] of [[3, suite.slice(1, -1)], [4, suite.slice(-1)]] as const) {
        const stage = document.createElement("div"); for (let n = 0; n <= 10; n++) { const x = document.createElement("button"); x.className = "pad"; x.dataset.n = String(n); stage.appendChild(x); }
        mod("nenuphars").hint(it, aide, { stage });
        expect([b, aide, Array.from(stage.querySelectorAll<HTMLElement>(".glow")).map((x) => Number(x.dataset.n)).sort((x, y) => x - y)]).toEqual([b, aide, [...attendu].sort((x, y) => x - y)]);
      }
      expect(mod("nenuphars").tip(it)).toContain(b.stride < 0 ? "10, (9), 8" : "0, (1), 2");
    }
  });
  test("la phrase dit le sens, et la réussite redit toute la suite", () => {
    const t = phrasesNenuphars().map((x) => x.text);
    expect(t).toContain("La grenouille recule de 2 en 2, en partant du 10. Où arrive-t-elle après 3 bonds ?");
    expect(t).toContain("Oui ! 10, 8, 6, 4 : la grenouille arrive sur le 4.");
    expect(t).toContain("La grenouille saute de 2 en 2, en partant du 3. Où arrive-t-elle après 2 bonds ?");
    expect(t).toContain("De 2 en 2 : 3, 5…");
  });
});
