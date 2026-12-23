// « Le voyage dans l'espace » (livraison 6, lot 3) : ce que l'appli sait du ciel, sans rien d'affiché. Les planètes dépassent
// le programme de maternelle : une phrase simple par planète, aucun nombre (ni distances, ni lunes des autres planètes :
// leur compte change souvent), et Pluton planète naine au niveau 5 (D29). Les faits et leurs sources : README,
// « Lot 3, 2e partie ». Module pur, sans DOM.
import type { Pt } from "./zones";

export interface Astre {
  id: string;
  /** « Mercure », « la Terre », « une étoile » : le nom dit dans toutes les phrases */
  nom: string;
  /** une phrase courte, dite quand l'enfant a trouvé */
  fait: string;
  /** où chercher : la deuxième aide, juste après « Cherche Saturne. » */
  ou: string;
  /** la même, quand on ne dit pas le nom : elle suit « La planète que tu cherches » ou « La planète que tu vois » (avec un
   *  pronom, on croirait qu'elle parle de ce que l'enfant vient de toucher) */
  la?: string;
  /** la devinette */
  qui?: string;
}
const A = (id: string, nom: string, fait: string, ou: string, qui?: string, la?: string): Astre => ({ id, nom, fait, ou, ...(qui ? { qui } : {}), ...(la ? { la } : {}) });

/** Les huit planètes, de la plus proche du Soleil à la plus lointaine. */
export const PLANETES: Astre[] = [
  A("mercure", "Mercure", "C'est la plus petite des huit planètes.", "C'est une petite planète grise, tout près du Soleil.", "Je suis la plus petite des huit planètes, et la plus proche du Soleil.", "est petite et grise, tout près du Soleil"),
  A("venus", "Vénus", "C'est la plus chaude des huit planètes.", "Elle est jaune pâle, entre Mercure et la Terre.", "Je suis la plus chaude des huit planètes : mon air très épais garde la chaleur.", "est jaune pâle, entre Mercure et la Terre"),
  A("terre", "la Terre", "C'est là que nous vivons tous.", "Elle est bleue, avec des nuages blancs.", "C'est sur moi que tu vis, avec les animaux et les plantes.", "est bleue, avec des nuages blancs"),
  A("mars", "Mars", "On l'appelle la planète rouge : elle est couverte de poussière rouillée.", "Elle est rouge, juste après la Terre.", "Je suis couverte de poussière rouillée, et des robots roulent sur moi.", "est rouge, juste après la Terre"),
  A("jupiter", "Jupiter", "C'est la plus grosse des huit planètes.", "C'est la plus grosse, avec des bandes de nuages.", "Je suis la plus grosse des huit planètes. Ma tache rouge est une tempête géante.", "est la plus grosse, avec des bandes de nuages"),
  A("saturne", "Saturne", "Ses grands anneaux sont faits de morceaux de glace et de roche.", "Elle a de grands anneaux.", "Mes grands anneaux sont faits de morceaux de glace et de roche.", "a de grands anneaux"),
  A("uranus", "Uranus", "Elle tourne couchée, comme une balle qui roule.", "Elle est bleu-vert, entre Saturne et Neptune.", "Je tourne couchée, comme une balle qui roule.", "est bleu-vert, entre Saturne et Neptune"),
  A("neptune", "Neptune", "C'est la plus lointaine des huit planètes, et c'est là que le vent souffle le plus fort.", "Elle est bleue, et c'est la plus loin du Soleil.", "Je suis la plus lointaine des huit planètes, et c'est chez moi que le vent souffle le plus fort.", "est bleue, et c'est la plus loin du Soleil"),
];
export const IDS_PLANETES = PLANETES.map((p) => p.id);
/** Pluton, dite au niveau 5 (D29) ; le Soleil, au milieu de tout. */
export const PLUTON = A("pluton", "Pluton", "C'est une planète naine. Avant, on la comptait avec les autres planètes.", "Elle est toute petite, avec une tache claire en forme de cœur.", "Je suis toute petite, j'ai une tache en forme de cœur, et on m'appelle une planète naine.", "est toute petite, avec une tache claire en forme de cœur");
export const SOLEIL = A("soleil", "le Soleil", "C'est une étoile, et les huit planètes tournent autour de lui.", "C'est lui qui brille le plus.", "Je suis une étoile, et les huit planètes tournent autour de moi.");
/** Les quatre petites, les quatre géantes. */
export const GROUPES = { petites: IDS_PLANETES.slice(0, 4), geantes: IDS_PLANETES.slice(4), toutes: IDS_PLANETES } as const;
export type GroupeId = keyof typeof GROUPES;
/** La phrase qui aide à retenir l'ordre : la première lettre de chaque mot est celle d'une planète (Cité de l'espace, fiche
 *  de maternelle). */
export const PHRASE_PLANETES = "Me voici tout mouillé, j'ai suivi un nuage.";

// ---------- Le ciel, au-dessus de la maison ----------
export type CielId = "jour" | "nuit";
/** Ce qu'on voit dans le ciel ; « oiseau » est seulement nommé, jamais demandé. */
export const CIEL: Record<CielId, Astre[]> = {
  jour: [
    A("soleil", "le Soleil", "C'est une étoile. On ne le regarde jamais en face : sa lumière abîme les yeux.", "Il est jaune, et il brille très fort."),
    A("lune", "la Lune", "On la voit parfois en plein jour, toute pâle.", "Elle est toute pâle. On n'en voit que la moitié."),
    A("nuage", "un nuage", "Il est fait de toutes petites gouttes d'eau.", "Il est blanc, et il a l'air tout doux."),
    A("oiseau", "un oiseau", "Il vole avec ses ailes.", "Il a deux ailes."),
  ],
  nuit: [
    A("lune", "la Lune", "Elle ne fait pas de lumière : c'est le Soleil qui l'éclaire.", "Elle est toute ronde, avec des taches grises."),
    A("etoile", "une étoile", "Le jour, les étoiles sont toujours là, mais le ciel est trop clair pour les voir.", "C'est un petit point qui brille."),
    A("filante", "une étoile filante", "Ce n'est pas une étoile : c'est un petit caillou qui brûle en traversant l'air.", "C'est un trait de lumière."),
    A("nuage", "un nuage", "Il est fait de toutes petites gouttes d'eau.", "Il est tout sombre, et il cache des étoiles."),
  ],
};
export const DEMANDES: Record<CielId, string[]> = { jour: ["soleil", "lune", "nuage"], nuit: ["lune", "etoile", "filante"] };

/** « Le jour, ou la nuit ? » : la question, la réponse, ce qu'on dit quand c'est juste, puis quand ça ne l'est pas. */
export interface Moment { id: string; question: string; rep: CielId; oui: string; non: string }
export const MOMENTS: Moment[] = [
  { id: "soleil", question: "Quand voit-on le Soleil ?", rep: "jour", oui: "Le jour, le Soleil nous éclaire.", non: "La nuit, on ne voit pas le Soleil." },
  { id: "etoiles", question: "Quand voit-on beaucoup d'étoiles ?", rep: "nuit", oui: "La nuit, le ciel est tout noir, et on voit les étoiles.", non: "Le jour, le ciel est trop clair pour voir les étoiles." },
  { id: "noir", question: "Quand fait-il noir dehors ?", rep: "nuit", oui: "La nuit, le Soleil ne nous éclaire plus.", non: "Le jour, il fait clair." },
  { id: "clair", question: "Quand fait-il clair dehors ?", rep: "jour", oui: "Le jour, c'est le Soleil qui donne la lumière.", non: "La nuit, il fait noir." },
  { id: "rue", question: "Quand allume-t-on les lumières de la rue ?", rep: "nuit", oui: "La nuit, elles éclairent notre chemin.", non: "Le jour, la lumière du Soleil suffit." },
  { id: "dormir", question: "Quand dors-tu le plus longtemps ?", rep: "nuit", oui: "La nuit, tout ton corps se repose.", non: "Le jour, on joue, et on fait parfois une petite sieste." },
  { id: "ombre", question: "Quand le Soleil dessine-t-il ton ombre par terre ?", rep: "jour", oui: "Le jour, ton corps arrête la lumière du Soleil : de l'autre côté, c'est ton ombre.", non: "La nuit, le Soleil n'est pas là pour faire ton ombre." },
];

// ---------- La Terre et la Lune qui tournent ----------
// Vue d'au-dessus du pôle Nord, la Terre tourne dans le sens inverse des aiguilles d'une montre, la Lune aussi ; l'enfant
// peut tourner dans le sens qu'il veut.
/** Où est la maison, quand elle est à l'angle a (degrés, 0 en haut, dans le sens des aiguilles) et que la lumière du Soleil
 *  vient de l'angle s ? « marge » : ni l'un ni l'autre, tout près de la limite. */
export function cotePour(a: number, s: number, marge = 14): CielId | null {
  const d = Math.abs((((a - s) % 360) + 540) % 360 - 180); // l'écart avec la direction du Soleil, de 0 à 180
  return d <= 90 - marge ? "jour" : d >= 90 + marge ? "nuit" : null;
}
/** L'écart le plus court d'un angle à un autre, de -180 à 180. */
export const ecart = (de: number, a: number) => ((((a - de) % 360) + 540) % 360) - 180;

// ---------- Les questions en images ----------
/** Une image de réponse : un dessin de l'atelier (« espace/lune ») ou un mot de l'imagier (« 🔦 »). */
export interface Carte { id: string; nom: string; image: string }
const C = (id: string, nom: string, image: string): Carte => ({ id, nom, image });
const LUNE = C("lune", "la Lune", "espace/lune"), LE_SOLEIL = C("soleil", "le Soleil", "espace/soleil"), TERRE = C("terre", "la Terre", "espace/terre"),
  MARS = C("mars", "Mars", "espace/mars"), SATURNE = C("saturne", "Saturne", "espace/saturne");
export interface Question { id: string; niveau: 2 | 6; question: string; bonne: Carte; oui: string; aide: string; leurres: [Carte, string][] }
export const QUESTIONS: Question[] = [
  { id: "autour-terre", niveau: 2, question: "Qui tourne autour de la Terre ?", bonne: LUNE, oui: "La Lune tourne autour de la Terre.", aide: "Cherche ce que tu vois souvent le soir, tout rond, ou en croissant.",
    leurres: [[LE_SOLEIL, "Le Soleil ne tourne pas autour de la Terre : c'est la Terre qui tourne autour de lui."], [SATURNE, "Saturne est très loin d'ici, et elle tourne autour du Soleil."]] },
  { id: "autour-soleil", niveau: 2, question: "Autour de quoi la Terre tourne-t-elle ?", bonne: LE_SOLEIL, oui: "La Terre tourne autour du Soleil, comme les sept autres planètes.", aide: "Cherche ce qui nous donne la lumière et la chaleur.",
    leurres: [[LUNE, "C'est le contraire : la Lune tourne autour de la Terre."], [MARS, "Mars aussi tourne autour du Soleil."]] },
  { id: "eclaire-lune", niveau: 2, question: "Qui éclaire la Lune ?", bonne: LE_SOLEIL, oui: "Le Soleil éclaire la Lune. Elle, elle ne fait pas de lumière.", aide: "Cherche ce qui éclaire aussi la Terre.",
    leurres: [[C("lampe", "une lampe de poche", "🔦"), "Une lampe de poche n'éclaire pas si loin."], [C("ampoule", "une ampoule", "💡"), "Une ampoule éclaire une pièce, pas la Lune."]] },
  { id: "etoile", niveau: 2, question: "Lequel des trois est une étoile ?", bonne: LE_SOLEIL, oui: "Le Soleil est une étoile. Il a l'air plus grand que les autres, parce qu'il est bien plus près de nous.", aide: "Une étoile fait sa propre lumière.",
    leurres: [[LUNE, "La Lune n'est pas une étoile : elle ne fait pas de lumière."], [TERRE, "La Terre est une planète."]] },
  { id: "vie", niveau: 2, question: "Où vivent les animaux et les plantes ?", bonne: TERRE, oui: "La Terre est la seule planète où l'on connaît des êtres vivants.", aide: "Cherche l'endroit où tu vis, toi aussi.",
    leurres: [[LUNE, "Sur la Lune, il n'y a pas d'air, et rien ne pousse."], [MARS, "Sur Mars, on n'a trouvé aucun animal, aucune plante."]] },
  { id: "marche", niveau: 6, question: "Où des astronautes ont-ils déjà marché ?", bonne: LUNE, oui: "Des astronautes ont marché sur la Lune.", aide: "Cherche ce qui est bien plus près de nous que les planètes.",
    leurres: [[MARS, "Sur Mars, seuls des robots ont roulé."], [LE_SOLEIL, "Le Soleil est bien trop chaud pour qu'on s'en approche."]] },
  { id: "robot", niveau: 6, question: "Qui a roulé sur Mars ?", bonne: C("robot", "un robot à six roues", "espace/robot"), oui: "Des robots à six roues ont roulé sur Mars, et ils nous ont envoyé des photos.", aide: "Cherche deux yeux, tout en haut d'un mât.",
    leurres: [[C("voiture", "une voiture", "🚗"), "Aucune voiture n'a roulé sur Mars."], [C("velo", "un vélo", "🚲"), "Personne n'a fait de vélo sur Mars."]] },
  { id: "fusee", niveau: 6, question: "Qu'est-ce qui emporte les astronautes dans l'espace ?", bonne: C("fusee", "une fusée", "espace/fusee"), oui: "Une fusée, très puissante, emporte les astronautes dans l'espace.", aide: "Cherche ce qui crache du feu au décollage.",
    leurres: [[C("helico", "un hélicoptère", "🚁"), "Un hélicoptère s'appuie sur l'air pour voler. Dans l'espace, il n'y a pas d'air."], [C("ballon", "un ballon", "🎈"), "Un ballon monte, mais jamais jusque dans l'espace."]] },
  { id: "combinaison", niveau: 6, question: "Que met-on pour sortir dans l'espace ?", bonne: C("astronaute", "une combinaison d'astronaute", "espace/astronaute"), oui: "Dans l'espace, il n'y a pas d'air : la combinaison en donne à l'astronaute.", aide: "Il faut de l'air pour respirer, et un casque.",
    leurres: [[C("maillot", "un maillot de bain", "🩱"), "Un maillot de bain, c'est pour nager."], [C("chapeau", "un chapeau", "🎩"), "Un chapeau ne donne pas d'air pour respirer."]] },
  { id: "telescope", niveau: 6, question: "Avec quoi voit-on mieux les planètes ?", bonne: C("telescope", "un télescope", "🔭"), oui: "Un télescope montre de plus près ce qui est très loin.", aide: "Cherche ce qu'il y a dans l'observatoire de Nova.",
    leurres: [[C("loupe", "une loupe", "🔍"), "Une loupe sert à voir de tout petits objets, tout près."], [C("lampe", "une lampe de poche", "🔦"), "Une lampe éclaire, mais elle ne rapproche pas."]] },
];

// ---------- Le voyage vers la Lune ----------
export interface Etape { id: string; dit: string }
export const VOYAGE: Etape[] = [
  { id: "voyage-1", dit: "La fusée décolle." },
  { id: "voyage-2", dit: "Le vaisseau file vers la Lune." },
  { id: "voyage-3", dit: "Les astronautes marchent sur la Lune." },
  { id: "voyage-4", dit: "Puis ils reviennent, et leur capsule descend doucement sur la mer, avec ses parachutes." },
];

// ---------- Les scènes : où sont les planètes ----------
export interface Place { x: number; y: number; r: number }
export interface Disposition { vue: [number, number]; soleil: Place; places: Record<string, Place> }
const P = (x: number, y: number, r: number): Place => ({ x, y, r });
/** Le système solaire, pour toucher et pour chercher : ni les tailles ni les distances ne sont vraies, mais l'ordre, oui
 *  (le Soleil à gauche en paysage, en haut en portrait). */
export const SYSTEME: Record<"paysage" | "portrait", Disposition> = {
  paysage: { vue: [1100, 560], soleil: P(8, 280, 128), places: { mercure: P(214, 176, 21), venus: P(262, 388, 32), terre: P(364, 196, 35), mars: P(424, 408, 27), jupiter: P(566, 228, 88), saturne: P(744, 420, 60), uranus: P(864, 176, 46), neptune: P(1000, 388, 45), pluton: P(1046, 196, 17) } },
  portrait: { vue: [760, 940], soleil: P(380, 0, 124), places: { mercure: P(246, 128, 22), venus: P(524, 196, 34), terre: P(226, 268, 37), mars: P(504, 354, 29), jupiter: P(236, 486, 90), saturne: P(516, 566, 62), uranus: P(214, 712, 48), neptune: P(516, 782, 47), pluton: P(300, 872, 18) } },
};
/** L'orbite d'une planète : une ellipse autour du Soleil, qui passe par elle (demi-axes). */
export function orbite(d: Disposition, id: string, portrait: boolean): { rx: number; ry: number } {
  const p = d.places[id], k = 0.78, dx = p.x - d.soleil.x, dy = p.y - d.soleil.y;
  const a = portrait ? Math.hypot(dx / k, dy) : Math.hypot(dx, dy / k); // le demi-axe dans le sens de la marche
  return portrait ? { rx: a * k, ry: a } : { rx: a, ry: a * k };
}
/** Le rayon de chaque planète, en kilomètres (NASA) ; et leurs places côte à côte, à l'échelle. */
export const RAYONS_KM: Record<string, number> = { mercure: 2440, venus: 6052, terre: 6371, mars: 3390, jupiter: 69911, saturne: 58232, uranus: 25362, neptune: 24622 };
export const TAILLES: Record<"paysage" | "portrait", { vue: [number, number]; parKm: number; places: Record<string, [number, number]> }> = {
  paysage: { vue: [1100, 560], parKm: 122 / 69911, places: { mercure: [62, 196], venus: [118, 372], terre: [196, 200], mars: [250, 372], jupiter: [418, 280], saturne: [762, 280], uranus: [1010, 156], neptune: [1010, 404] } },
  portrait: { vue: [760, 940], parKm: 132 / 69911, places: { mercure: [92, 120], venus: [100, 270], terre: [228, 180], mars: [246, 330], jupiter: [520, 230], saturne: [380, 560], uranus: [210, 810], neptune: [540, 810] } },
};
export const contour = (p: Place, id: string): Pt[][] => [Array.from({ length: 16 }, (_, i) => [Math.round((p.x + p.r * Math.cos((i / 8) * Math.PI)) * 10) / 10, Math.round((p.y + p.r * Math.sin((i / 8) * Math.PI)) * 10) / 10] as Pt),
  // Saturne : ses anneaux se touchent aussi
  ...(id === "saturne" ? [Array.from({ length: 20 }, (_, i) => { const a = (i / 10) * Math.PI, u = p.r * 2.26 * Math.cos(a), v = p.r * 0.68 * Math.sin(a), t = (-14 * Math.PI) / 180; return [Math.round((p.x + u * Math.cos(t) - v * Math.sin(t)) * 10) / 10, Math.round((p.y + u * Math.sin(t) + v * Math.cos(t)) * 10) / 10] as Pt; })] : [])];

const TOUS = [...PLANETES, PLUTON, SOLEIL];
/** Où chercher, sans dire le nom. */
export const cherchee = (a: Astre) => (a.id === "soleil" ? "Cherche ce qui brille le plus." : `La planète ${a.id === "pluton" ? "naine " : ""}que tu cherches ${a.la}.`);
export const ASTRE: Record<string, Astre> = Object.fromEntries(TOUS.map((a) => [a.id, a]));
export const duCiel = (ciel: CielId, id: string): Astre => CIEL[ciel].find((a) => a.id === id)!;
