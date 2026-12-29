// « Les métiers d'Octave » (livraison 6, lot 7) : ce que l'activité sait des métiers, sans rien d'affiché. Trente-trois métiers, du plus
// connu au moins connu (trois rangs), chacun en femme et en homme ; leurs outils, leurs lieux, leurs véhicules, leurs chapeaux ; treize
// fabrications ou événements à remettre dans l'ordre ; qui appeler quand c'est grave, et les bons réflexes. Sources dans le README, « Lot 7 ».
//
// Une seule réponse doit se défendre : un outil dit aussi quels autres métiers s'en servent (`aussi`), un métier ceux qui lui ressemblent
// (PROCHES), un lieu ceux qui conviendraient aussi (`pas`) ; ceux-là ne sont jamais proposés à côté de la bonne réponse.
import type { Rng } from "./core";

export type Genre = "f" | "h";
export interface Metier {
  id: string; rang: 1 | 2 | 3;
  /** le nom au masculin, au féminin, avec l'article */
  h: string; f: string;
  /** « La boulangère fait le pain et les croissants. » */
  fait: string;
  /** quand on a besoin de lui : l'histoire et la question */
  besoin: string;
  /** une idée pour le reconnaître, qui ne dit ni son nom, ni son lieu */
  indice: string;
  /** ses outils, du plus connu au moins connu */
  outils: string[];
  lieu?: string; vehicule?: string;
}
const M = (id: string, rang: 1 | 2 | 3, h: string, f: string, fait: string, besoin: string, indice: string, outils: string, lieu?: string, vehicule?: string): Metier =>
  ({ id, rang, h, f, fait, besoin, indice, outils: outils ? outils.split(" ") : [], ...(lieu ? { lieu } : {}), ...(vehicule ? { vehicule } : {}) });
export const METIERS: Metier[] = [
  // les métiers qu'on croise tous les jours
  M("boulanger", 1, "le boulanger", "la boulangère", "fait le pain et les croissants", "Il n'y a plus de pain pour le petit déjeuner. Qui peut en faire du tout frais ?", "Pense au grand four, où ça sent si bon.", "four rouleau pelle_pain farine", "boulangerie"),
  M("pompier", 1, "le pompier", "la pompière", "éteint les incendies et aide les gens en danger", "De la fumée sort d'une maison. Qui va éteindre le feu ?", "Pense au grand camion rouge, avec sa longue échelle.", "lance extincteur echelle", "caserne", "camion_pompiers"),
  M("eboueur", 1, "l'éboueur", "l'éboueuse", "ramasse les poubelles dans les rues", "La poubelle de la rue est pleine. Qui va la vider ?", "Pense au camion qui avale les sacs.", "bac pince", "rue", "camion_poubelle"),
  M("facteur", 1, "le facteur", "la factrice", "apporte les lettres et les colis", "Mamie t'a envoyé un colis. Qui va te l'apporter ?", "Pense au vélo jaune, avec ses grosses sacoches.", "lettres sacoche colis", "poste", "velo"),
  M("docteur", 1, "le docteur", "la docteure", "soigne les gens malades", "Tu as de la fièvre, et tu tousses beaucoup. Qui va te soigner ?", "Pense au stéthoscope, pour écouter ton cœur.", "stethoscope thermometre pansement vaccin", "cabinet"),
  M("maitre", 1, "le maître", "la maîtresse", "apprend aux enfants à lire et à compter", "Tu voudrais apprendre à lire. Qui peut t'apprendre ?", "Pense au grand tableau, devant toute la classe.", "tableau cahiers", "ecole"),
  M("cuisinier", 1, "le cuisinier", "la cuisinière", "prépare les repas du restaurant", "Au restaurant, tu as commandé des pâtes. Qui les prépare ?", "Pense aux grandes marmites, toutes chaudes.", "marmite poele louche fouet", "restaurant"),
  M("agriculteur", 1, "l'agriculteur", "l'agricultrice", "cultive les champs et élève des vaches", "Il faut du blé pour faire la farine. Qui le fait pousser ?", "Pense au tracteur, avec ses très grosses roues.", "paille fourche bidon_lait graines", "ferme", "tracteur"),
  M("coiffeur", 1, "le coiffeur", "la coiffeuse", "coupe les cheveux", "Tes cheveux te tombent dans les yeux. Qui peut les couper ?", "Pense au peigne, et au miroir.", "ciseaux peigne seche_cheveux brosse", "salon"),
  M("macon", 1, "le maçon", "la maçonne", "construit les murs des maisons", "Il faut un grand mur en briques. Qui va le construire ?", "Pense aux briques, posées l'une sur l'autre.", "briques truelle betonniere", "chantier"),
  M("policier", 1, "le policier", "la policière", "protège les gens et arrête les voleurs", "On a volé le vélo de Basile. Qui va chercher le voleur ?", "Pense au sifflet, et à la voiture avec sa sirène.", "sifflet insigne baton", "commissariat", "voiture_police"),
  M("pilote", 1, "le pilote d'avion", "la pilote d'avion", "fait voler les avions", "Tu pars en vacances, très loin, au-dessus de la mer. Qui conduit l'avion ?", "Pense à tous les cadrans, tout devant, dans la cabine.", "manche tableau_bord casque_audio", "aeroport", "avion"),
  // ceux qu'on va voir de temps en temps
  M("veterinaire", 2, "le vétérinaire", "la vétérinaire", "soigne les animaux", "Le chat de Mona est malade. Qui peut le soigner ?", "Pense à la collerette, autour du cou du chien.", "collerette caisse_chat", "clinique"),
  M("dentiste", 2, "le dentiste", "la dentiste", "soigne les dents", "Tu as mal à une dent. Qui va la soigner ?", "Pense au fauteuil qui se penche en arrière.", "miroir_dent fauteuil dentier", "dentisterie"),
  M("jardinier", 2, "le jardinier", "la jardinière", "plante des fleurs et taille les arbres", "Les arbres du parc ont des branches trop longues. Qui va les tailler ?", "Pense à l'arrosoir, et à la brouette.", "arrosoir rateau brouette secateur", "jardin"),
  M("mecanicien", 2, "le mécanicien", "la mécanicienne", "répare les voitures", "La voiture ne démarre plus. Qui peut la réparer ?", "Pense au cric, qui soulève la voiture.", "pneu cle cric", "garage"),
  M("plombier", 2, "le plombier", "la plombière", "répare les robinets et les tuyaux", "L'eau coule partout sous l'évier. Qui peut réparer le tuyau ?", "Pense à la ventouse, qui débouche l'évier.", "robinet tuyaux ventouse"),
  M("menuisier", 2, "le menuisier", "la menuisière", "fabrique des portes et des tables en bois", "Il faut une nouvelle porte en bois. Qui peut la fabriquer ?", "Pense à la scie, et au marteau.", "scie planches marteau rabot", "menuiserie"),
  M("peintre", 2, "le peintre", "la peintre", "peint les murs des maisons", "Tu voudrais des murs bleus dans ta chambre. Qui peut les peindre ?", "Pense au gros rouleau, plein de couleur.", "pot_peinture rouleau_peinture echelle"),
  M("pecheur", 2, "le pêcheur", "la pêcheuse", "attrape des poissons dans la mer", "Il n'y a plus de poisson au marché. Qui va en attraper ?", "Pense au grand filet, jeté dans l'eau.", "filet canne ancre", "port", "bateau"),
  M("photographe", 2, "le photographe", "la photographe", "prend de belles photos", "Toute la famille est là, bien habillée. Qui va faire une belle photo ?", "Pense à l'appareil, posé sur ses trois pattes.", "appareil trepied photos", "studio"),
  M("conducteur", 2, "le conducteur de train", "la conductrice de train", "conduit les trains", "Tu montes dans le train. Qui le conduit ?", "Pense à la cabine, tout devant, sur les rails.", "manette", "gare", "train"),
  // ceux qu'on découvre
  M("apiculteur", 3, "l'apiculteur", "l'apicultrice", "élève des abeilles et récolte leur miel", "Il n'y a plus de miel dans le pot. Qui va en récolter ?", "Pense au voile, qui protège des piqûres.", "ruche enfumoir cadre_miel", "rucher"),
  M("architecte", 3, "l'architecte", "l'architecte", "dessine les plans des maisons", "La ville voudrait une nouvelle école. Qui va dessiner le plan ?", "Pense à la grande feuille, et à l'équerre.", "plan maquette equerre", "bureau"),
  M("couturier", 3, "le couturier", "la couturière", "coud des vêtements", "Tu voudrais un costume de dragon à ta taille. Qui peut le coudre ?", "Pense à l'aiguille, et au fil.", "aiguille machine_coudre bobine mannequin", "couture"),
  M("electricien", 3, "l'électricien", "l'électricienne", "installe les lampes et les prises", "Dans la maison toute neuve, il n'y a pas encore de lampes. Qui va les installer ?", "Pense aux fils, cachés dans les murs.", "ampoule prise tournevis"),
  M("fleuriste", 3, "le fleuriste", "la fleuriste", "fait des bouquets et vend des fleurs", "Tu voudrais offrir un bouquet à mamie. Qui peut le faire ?", "Pense aux roses et aux tulipes, dans leurs vases.", "bouquet vase ruban", "fleuristerie"),
  M("chercheur", 3, "le chercheur", "la chercheuse", "fait des expériences pour comprendre le monde", "On voudrait trouver un nouveau médicament. Qui va faire les expériences ?", "Pense au microscope, et aux tubes à essai.", "microscope eprouvette loupe", "laboratoire"),
  M("bibliothecaire", 3, "le bibliothécaire", "la bibliothécaire", "prête des livres", "Tu voudrais emprunter un livre sur les dinosaures. Qui peut te le prêter ?", "Pense aux grandes étagères, pleines d'histoires.", "livres rayon chariot_livres", "bibliotheque"),
  M("archeologue", 3, "l'archéologue", "l'archéologue", "cherche des objets très anciens dans la terre", "On a trouvé un vase très ancien sous la terre. Qui va le dégager tout doucement ?", "Pense au petit pinceau, qui enlève la terre.", "vase_ancien pinceau_fouille tamis", "fouilles"),
  M("astronaute", 3, "l'astronaute", "l'astronaute", "voyage dans l'espace", "La fusée est prête à partir. Qui monte dedans ?", "Là-haut, tout flotte, même les gens.", "sachet", "station", "fusee"),
  M("ambulancier", 3, "l'ambulancier", "l'ambulancière", "conduit les malades à l'hôpital", "Un monsieur s'est cassé la jambe. Qui va le conduire à l'hôpital ?", "Pense au brancard, pour porter les blessés.", "brancard trousse", "hopital", "ambulance"),
  M("volcanologue", 3, "le volcanologue", "la volcanologue", "étudie les volcans", "Le volcan gronde un peu. Qui va l'étudier ?", "Pense à la lave, rouge et brûlante.", "sismometre drone", "volcan"),
];
export const METIER: Record<string, Metier> = Object.fromEntries(METIERS.map((m) => [m.id, m]));
export const Maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Un personnage : un métier, et une femme ou un homme (« boulanger-f »). C'est aussi le nom de son image. */
export const perso = (id: string, g: Genre) => `${id}-${g}`;
export const metierDe = (p: string) => METIER[p.slice(0, -2)];
export const genreDe = (p: string) => p.slice(-1) as Genre;
export const nomDe = (p: string) => metierDe(p)[genreDe(p)];
/** « La boulangère fait le pain et les croissants. » */
export const phraseDe = (p: string) => `${Maj(nomDe(p))} ${metierDe(p).fait}.`;
/** Deux métiers qu'on ne propose pas ensemble : l'un pourrait se défendre à la place de l'autre. */
const PROCHES: [string, string][] = [["docteur", "ambulancier"], ["docteur", "pompier"], ["docteur", "chercheur"], ["docteur", "dentiste"], ["pompier", "ambulancier"], ["pompier", "policier"], ["policier", "ambulancier"], ["boulanger", "cuisinier"], ["agriculteur", "jardinier"], ["agriculteur", "apiculteur"], ["agriculteur", "veterinaire"], ["jardinier", "fleuriste"],
  ["macon", "architecte"], ["pilote", "astronaute"], ["chercheur", "volcanologue"], ["chercheur", "archeologue"], ["archeologue", "volcanologue"], ["maitre", "bibliothecaire"], ["electricien", "plombier"], ["macon", "peintre"], ["architecte", "chercheur"], ["pecheur", "cuisinier"], ["chercheur", "astronaute"], ["pompier", "pilote"], ["electricien", "mecanicien"]];
export const proches = (a: string, b: string) => a === b || PROCHES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// ---------- Les outils ----------
export interface Outil {
  id: string; nom: string;
  /** son image : un dessin de metiers_art.ts, un emoji de l'imagier, ou un dessin d'une autre activité (« volcan/roue ») */
  art: string;
  /** à quoi il sert : « cuire le pain » (à l'infinitif) */
  pour: string;
  /** « Les ciseaux servent », « Le four sert » */
  pl?: boolean;
  /** ceux qui s'en servent aussi, ou qui pourraient */
  aussi: string[];
  /** « Que lui faut-il pour… ? » ne va pas : ce n'est pas lui qui apprend à écrire, qui reçoit le colis ; la phrase seule ne se comprend pas */
  pasPour?: boolean;
  /** jamais montré avec « Qui s'en sert pour travailler ? » (un repas ne sert pas à travailler) */
  pasQui?: boolean;
}
const O = (id: string, nom: string, art: string, pour: string, aussi = "", pl = false): Outil => ({ id, nom, art, pour, aussi: aussi ? aussi.split(" ") : [], ...(pl ? { pl } : {}) });
export const OUTILS: Outil[] = [
  O("four", "le four à pain", "four", "cuire le pain", "cuisinier"),
  O("rouleau", "le rouleau à pâtisserie", "rouleau", "étaler la pâte", "cuisinier"),
  O("pelle_pain", "la grande pelle en bois", "pelle_pain", "sortir le pain du four", "cuisinier macon jardinier archeologue agriculteur eboueur menuisier"),
  O("farine", "le sac de farine", "farine", "faire la pâte à pain", "cuisinier agriculteur"),
  O("lance", "la lance à eau", "lance", "arroser le feu", "jardinier eboueur agriculteur"),
  O("extincteur", "l'extincteur", "🧯", "éteindre un petit feu", "cuisinier mecanicien policier ambulancier pilote conducteur chercheur"),
  O("echelle", "la grande échelle", "🪜", "monter très haut", "electricien jardinier macon menuisier bibliothecaire eboueur architecte plombier archeologue agriculteur photographe"),
  O("bac", "la grosse poubelle", "bac", "garder les déchets jusqu'au passage du camion", "jardinier cuisinier macon maitre"),
  O("pince", "la longue pince", "pince", "ramasser les papiers par terre", "jardinier cuisinier plombier electricien mecanicien"),
  O("lettres", "le courrier", "✉️", "donner des nouvelles à quelqu'un", "maitre"),
  O("sacoche", "la grosse sacoche", "sacoche", "porter les lettres", "docteur plombier photographe maitre electricien policier"),
  O("colis", "le colis", "📦", "envoyer un cadeau à quelqu'un qui habite loin", "fleuriste couturier"),
  O("stethoscope", "le stéthoscope", "🩺", "écouter le cœur", "veterinaire ambulancier pompier dentiste"),
  O("thermometre", "le thermomètre", "🌡️", "savoir si on a de la fièvre", "veterinaire ambulancier pompier chercheur cuisinier volcanologue boulanger"),
  O("pansement", "le pansement", "🩹", "protéger un bobo", "veterinaire ambulancier pompier maitre dentiste"),
  O("vaccin", "le vaccin", "💉", "ne pas attraper une maladie", "veterinaire ambulancier chercheur dentiste pompier"),
  O("tableau", "le tableau de la classe", "tableau", "montrer la leçon à tous les élèves", "architecte chercheur peintre"),
  O("cahiers", "les cahiers des élèves", "cahiers", "apprendre à écrire", "bibliothecaire", true),
  O("marmite", "la marmite", "marmite", "cuire la soupe", "agriculteur"),
  O("poele", "la poêle", "🍳", "cuire les œufs", ""),
  O("louche", "la louche", "louche", "servir la soupe", ""),
  O("fouet", "le fouet de cuisine", "fouet", "battre les œufs", "boulanger"),
  O("paille", "la botte de paille", "paille", "faire un lit bien sec aux vaches", "jardinier veterinaire macon"),
  O("fourche", "la fourche", "fourche", "ramasser la paille", "jardinier"),
  O("bidon_lait", "le bidon de lait", "bidon_lait", "garder le lait des vaches", "cuisinier boulanger veterinaire"),
  O("graines", "le sachet de graines", "graines", "faire pousser des légumes", "jardinier fleuriste"),
  O("ciseaux", "les ciseaux", "✂️", "couper bien droit", "couturier fleuriste maitre jardinier architecte docteur ambulancier cuisinier facteur veterinaire bibliothecaire electricien menuisier pecheur", true),
  O("peigne", "le peigne", "🪮", "démêler les cheveux", "veterinaire"),
  O("seche_cheveux", "le sèche-cheveux", "seche_cheveux", "sécher les cheveux mouillés", ""),
  O("brosse", "la brosse à cheveux", "brosse", "lisser les cheveux longs", "veterinaire"),
  O("briques", "les briques", "🧱", "construire un mur", "architecte", true),
  O("truelle", "la truelle", "truelle", "étaler le ciment", "archeologue jardinier"),
  O("betonniere", "la bétonnière", "betonniere", "mélanger le béton", ""),
  O("sifflet", "le sifflet", "sifflet", "arrêter les voitures au carrefour", "maitre conducteur"),
  O("insigne", "l'insigne", "insigne", "montrer qu'on a le droit d'arrêter les voleurs", "pilote conducteur pompier"),
  O("baton", "le bâton lumineux", "baton", "guider les voitures dans la nuit", "pilote pompier ambulancier conducteur eboueur"),
  O("manche", "le volant de l'avion", "manche", "faire tourner l'avion", ""),
  O("tableau_bord", "les cadrans", "tableau_bord", "savoir à quelle hauteur on vole", "conducteur astronaute mecanicien policier ambulancier pompier agriculteur eboueur pecheur", true),
  O("casque_audio", "le casque à écouteurs", "🎧", "parler avec la tour de contrôle", "conducteur astronaute photographe chercheur volcanologue policier macon menuisier jardinier agriculteur"),
  O("collerette", "la collerette", "collerette", "empêcher le chien de lécher son bobo", "couturier"),
  O("caisse_chat", "la caisse de transport", "caisse_chat", "emmener le chat sans qu'il se sauve", ""),
  O("miroir_dent", "le tout petit miroir", "miroir_dent", "voir derrière les dents", "coiffeur"),
  O("fauteuil", "le fauteuil qui se penche", "fauteuil", "allonger le patient, la bouche bien ouverte", "coiffeur docteur"),
  O("dentier", "la grosse mâchoire en plastique", "dentier", "montrer comment bien se brosser les dents", "maitre"),
  O("arrosoir", "l'arrosoir", "arrosoir", "donner à boire aux fleurs", "fleuriste agriculteur"),
  O("rateau", "le râteau", "rateau", "ramasser les feuilles mortes", "agriculteur eboueur macon"),
  O("brouette", "la brouette", "brouette", "transporter la terre", "macon agriculteur archeologue eboueur"),
  O("secateur", "le sécateur", "secateur", "couper les petites branches", "fleuriste agriculteur"),
  O("pneu", "le pneu", "volcan/roue", "remplacer une roue crevée", "agriculteur eboueur pompier"),
  O("cle", "la clé à molette", "🔧", "serrer les écrous", "plombier electricien menuisier conducteur pilote agriculteur pompier astronaute pecheur eboueur"),
  O("cric", "le cric", "cric", "soulever la voiture", "agriculteur eboueur pompier"),
  O("robinet", "le robinet tout neuf", "goutte/robinet_ferme", "remplacer celui qui fuit", "cuisinier jardinier coiffeur docteur dentiste veterinaire fleuriste"),
  O("tuyaux", "le tuyau de l'évier", "tuyaux", "faire partir l'eau sale", "macon mecanicien architecte"),
  O("ventouse", "la ventouse", "🪠", "déboucher l'évier", ""),
  O("scie", "la scie", "🪚", "couper le bois", "jardinier macon plombier"),
  O("planches", "les planches", "planches", "fabriquer une table", "macon architecte", true),
  O("marteau", "le marteau", "🔨", "enfoncer des clous", "macon electricien plombier mecanicien archeologue volcanologue peintre architecte couturier docteur agriculteur jardinier astronaute"),
  O("rabot", "le rabot", "rabot", "rendre le bois tout lisse", ""),
  O("pot_peinture", "le pot de peinture", "dechets/peinture", "changer la couleur des murs", "macon menuisier"),
  O("rouleau_peinture", "le rouleau à peinture", "rouleau_peinture", "peindre un grand mur", "macon menuisier"),
  O("filet", "le filet", "filet", "attraper beaucoup de poissons à la fois", ""),
  O("canne", "la canne à pêche", "🎣", "attraper un poisson", ""),
  O("ancre", "l'ancre", "⚓", "empêcher le bateau de partir", ""),
  O("appareil", "l'appareil photo", "📷", "prendre une photo", "volcanologue archeologue architecte policier chercheur astronaute"),
  O("trepied", "le pied à trois pattes", "trepied", "tenir l'appareil photo bien droit", "volcanologue archeologue architecte chercheur"),
  O("photos", "les photos", "photos", "garder un souvenir", "policier archeologue architecte chercheur", true),
  O("manette", "la manette", "manette", "faire avancer et freiner le train", "pilote astronaute agriculteur macon"),
  O("ruche", "la ruche", "ruche", "loger les abeilles", "agriculteur"),
  O("enfumoir", "l'enfumoir", "enfumoir", "calmer les abeilles avec un peu de fumée", ""),
  O("cadre_miel", "le cadre plein de miel", "cadre_miel", "récolter le miel", "agriculteur"),
  O("plan", "le grand plan", "plan", "savoir où mettre les murs et les fenêtres", "macon electricien plombier menuisier archeologue jardinier peintre"),
  O("maquette", "la maquette", "maquette", "montrer la maison en tout petit", "macon menuisier archeologue maitre"),
  O("equerre", "l'équerre", "📐", "tracer des coins bien droits", "macon menuisier maitre couturier electricien plombier archeologue mecanicien peintre"),
  O("aiguille", "l'aiguille", "🪡", "coudre un bouton", "docteur veterinaire dentiste ambulancier pecheur"),
  O("machine_coudre", "la machine à coudre", "machine_coudre", "coudre très vite", ""),
  O("bobine", "la bobine de fil", "🧵", "garder le fil bien enroulé", "electricien pecheur"),
  O("mannequin", "le mannequin", "mannequin", "essayer la robe", "photographe coiffeur pompier ambulancier"),
  O("ampoule", "l'ampoule toute neuve", "💡", "éclairer la pièce", "photographe"),
  O("prise", "la prise toute neuve", "🔌", "brancher la lampe", "coiffeur couturier"),
  O("tournevis", "le tournevis", "🪛", "serrer les vis", "mecanicien plombier menuisier conducteur pilote macon astronaute photographe"),
  O("bouquet", "le bouquet", "💐", "faire plaisir à quelqu'un", "jardinier"),
  O("vase", "le vase", "vase", "garder les fleurs dans l'eau", "archeologue jardinier cuisinier"),
  O("ruban", "le ruban", "🎀", "faire un joli nœud", "couturier coiffeur boulanger"),
  O("microscope", "le microscope", "🔬", "voir des choses minuscules", "docteur volcanologue archeologue veterinaire"),
  O("eprouvette", "le tube à essai", "🧪", "mélanger des liquides", "docteur volcanologue"),
  O("loupe", "la loupe", "🔍", "regarder de tout près", "archeologue volcanologue policier docteur couturier photographe"),
  O("livres", "les livres", "📚", "découvrir des histoires", "maitre architecte chercheur archeologue", true),
  O("rayon", "la grande étagère", "rayon", "ranger les livres", "maitre menuisier boulanger fleuriste"),
  O("chariot_livres", "le chariot à livres", "chariot_livres", "remettre les livres à leur place", "maitre facteur"),
  O("vase_ancien", "le vase ancien", "🏺", "savoir comment on vivait autrefois", "fleuriste"),
  O("pinceau_fouille", "le petit pinceau", "pinceau_fouille", "enlever la terre tout doucement", "peintre maitre boulanger cuisinier architecte"),
  O("tamis", "le tamis", "tamis", "trouver les tout petits objets dans la terre", "macon jardinier boulanger cuisinier agriculteur"),
  O("sachet", "le repas en sachet", "sachet", "manger sans que tout s'envole", "cuisinier"),
  O("brancard", "le brancard", "brancard", "porter un blessé allongé", "pompier docteur"),
  O("trousse", "la trousse de secours", "trousse", "soigner un blessé tout de suite", "pompier docteur policier maitre veterinaire astronaute pilote conducteur volcanologue archeologue pecheur"),
  O("sismometre", "le sismomètre", "volcan/sismometre", "sentir quand la terre tremble", "chercheur archeologue architecte"),
  O("drone", "le drone", "volcan/drone", "regarder le cratère d'en haut", "photographe policier pompier architecte agriculteur archeologue pilote"),
];
for (const o of OUTILS) if (["lettres", "colis", "vaccin", "cahiers", "livres", "photos", "bouquet", "vase_ancien", "insigne", "robinet"].includes(o.id)) o.pasPour = true;
for (const o of OUTILS) if (o.id === "sachet") o.pasQui = true;
export const OUTIL: Record<string, Outil> = Object.fromEntries(OUTILS.map((o) => [o.id, o]));
export const aQui = (outil: string) => METIERS.filter((m) => m.outils.includes(outil)).map((m) => m.id);
/** Ce métier se sert-il de cet outil ? Vrai aussi quand il pourrait. */
export const seSert = (metier: string, outil: string) => METIER[metier].outils.includes(outil) || OUTIL[outil].aussi.includes(metier);
/** « Le four à pain sert à cuire le pain. » */
export const sertA = (id: string) => { const o = OUTIL[id]; return `${Maj(o.nom)} ${o.pl ? "servent" : "sert"} à ${o.pour}.`; };
/** Des outils qu'on ne propose pas ensemble quand on demande « pour faire quoi » : les deux conviendraient. */
const MEME_USAGE: string[][] = [["lance", "extincteur"], ["rateau", "fourche"], ["filet", "canne"], ["peigne", "brosse", "seche_cheveux"], ["pot_peinture", "rouleau_peinture"], ["rayon", "chariot_livres"], ["marmite", "louche", "poele", "fouet"], ["four", "rouleau", "pelle_pain", "farine"], ["aiguille", "machine_coudre", "bobine"], ["cle", "tournevis", "marteau"], ["ampoule", "prise"],
  ["plan", "maquette", "equerre"], ["ciseaux", "secateur", "scie"], ["loupe", "microscope"], ["truelle", "briques", "betonniere"], ["sacoche", "lettres", "colis"], ["pansement", "trousse", "vaccin"], ["pinceau_fouille", "tamis", "vase_ancien"], ["photos", "appareil", "trepied"], ["tuyaux", "robinet", "ventouse"], ["paille", "bidon_lait"], ["ruche", "cadre_miel", "enfumoir"], ["graines", "arrosoir"], ["sismometre", "drone"], ["vase", "bouquet"], ["thermometre", "stethoscope"], ["manche", "tableau_bord", "manette"], ["tableau", "cahiers"], ["livres", "cahiers"], ["echelle", "cric"], ["planches", "scie", "rabot"], ["bac", "pince"]];
/** Pour ce que fait le premier, les autres feraient aussi l'affaire (on peut arroser le feu avec un arrosoir). */
const CONVIENT: Record<string, string> = {
  four: "marmite poele", rouleau: "rouleau_peinture truelle", pelle_pain: "pince fourche planches", farine: "graines fouet",
  lance: "arrosoir tuyaux robinet", extincteur: "arrosoir tuyaux robinet", echelle: "rayon", bac: "brouette sacoche", pince: "rateau fourche pelle_pain brouette", sacoche: "caisse_chat brouette chariot_livres",
  stethoscope: "casque_audio sismometre", pansement: "collerette ruban", tableau: "livres plan maquette photos", marmite: "four", poele: "four", fourche: "pelle_pain brouette", bidon_lait: "marmite vase arrosoir pot_peinture eprouvette bac",
  graines: "lance tuyaux robinet brouette rateau sachet", ciseaux: "equerre", briques: "planches marteau plan", truelle: "rouleau_peinture pelle_pain pinceau_fouille", betonniere: "pelle_pain fouet louche brouette", sifflet: "baton insigne", baton: "ampoule",
  collerette: "caisse_chat", caisse_chat: "filet sacoche brouette", miroir_dent: "loupe microscope", fauteuil: "brancard", dentier: "brosse photos", arrosoir: "lance tuyaux robinet vase bidon_lait", rateau: "pelle_pain brouette bac", brouette: "bac chariot_livres pelle_pain sacoche",
  pneu: "cric cle", cle: "pince", cric: "echelle", tuyaux: "bac lance", ventouse: "pince lance", scie: "rabot", planches: "marteau tournevis", rabot: "rouleau", pot_peinture: "pinceau_fouille", rouleau_peinture: "pinceau_fouille echelle", filet: "ancre", canne: "ancre",
  appareil: "drone", ruche: "caisse_chat", cadre_miel: "louche", plan: "photos tableau", maquette: "photos", vase: "bidon_lait marmite arrosoir eprouvette vase_ancien", ruban: "bobine", microscope: "miroir_dent", eprouvette: "fouet louche marmite betonniere vase bidon_lait", loupe: "miroir_dent appareil",
  rayon: "bac", chariot_livres: "brouette echelle", pinceau_fouille: "brosse rateau pelle_pain", tamis: "rateau loupe microscope", brancard: "brouette", trousse: "stethoscope", drone: "appareil echelle", sachet: "marmite bac", ampoule: "baton",
};
const convient = (a: string, b: string) => !!CONVIENT[a]?.split(" ").includes(b);
export const memeUsage = (a: string, b: string) => a === b || convient(a, b) || convient(b, a) || MEME_USAGE.some((g) => g.includes(a) && g.includes(b));

// ---------- Les lieux ----------
export interface Lieu { id: string; nom: string; dit: string; art: string; /** les lieux où l'on pourrait aussi trouver ce métier */ pas: string[] }
const L = (id: string, nom: string, dit: string, pas = "", art = id): Lieu => ({ id, nom, dit, art, pas: pas ? pas.split(" ") : [] });
export const LIEUX: Lieu[] = [
  L("boulangerie", "la boulangerie", "À la boulangerie, on fait du pain et des croissants.", "restaurant"),
  L("caserne", "la caserne", "À la caserne, de grands camions rouges sont prêts à partir, le jour et la nuit.", "hopital commissariat"),
  L("rue", "la rue", "Dans la rue, on ramasse les poubelles.", ""),
  L("poste", "la poste", "À la poste, on envoie des lettres et des colis.", "rue"),
  L("cabinet", "le cabinet médical", "Au cabinet médical, on soigne les malades.", "hopital dentisterie clinique laboratoire"),
  L("ecole", "l'école", "À l'école, on apprend plein de choses.", "bibliotheque"),
  L("restaurant", "le restaurant", "Au restaurant, on mange de bons petits plats.", "boulangerie ecole hopital"),
  L("ferme", "la ferme", "À la ferme, on élève des animaux, et on cultive des champs.", "jardin rucher"),
  L("salon", "le salon de coiffure", "Au salon de coiffure, on se fait couper les cheveux.", "studio"),
  L("chantier", "le chantier", "Sur le chantier, on construit une maison.", "fouilles"),
  L("commissariat", "le commissariat", "Au commissariat, on demande de l'aide quand on a été volé.", "rue gare caserne aeroport"),
  L("aeroport", "l'aéroport", "À l'aéroport, les avions décollent et atterrissent.", "station"),
  L("clinique", "la clinique vétérinaire", "À la clinique vétérinaire, on soigne les animaux.", "ferme cabinet hopital"),
  L("dentisterie", "le cabinet dentaire", "Au cabinet dentaire, on soigne les dents.", "cabinet hopital"),
  L("jardin", "le jardin", "Dans le jardin, on plante des fleurs et des arbres.", "ferme fleuristerie rue"),
  L("garage", "le garage", "Au garage, on répare les voitures.", ""),
  L("menuiserie", "l'atelier du bois", "À l'atelier du bois, on scie et on rabote les planches.", "chantier"),
  L("port", "le port", "Au port, les bateaux rapportent du poisson.", ""),
  L("studio", "le studio photo", "Au studio photo, on fait de beaux portraits.", ""),
  L("gare", "la gare", "À la gare, on prend le train.", ""),
  L("rucher", "le rucher", "Au rucher, il y a beaucoup de ruches, et des milliers d'abeilles.", "ferme jardin"),
  L("bureau", "le bureau", "Au bureau, on dessine des plans sur une grande table.", "chantier"),
  L("couture", "l'atelier de couture", "À l'atelier de couture, on coud des vêtements.", "studio"),
  L("fleuristerie", "le magasin de fleurs", "Au magasin de fleurs, on fait de beaux bouquets.", "jardin"),
  L("laboratoire", "le laboratoire", "Au laboratoire, on fait des expériences.", "hopital cabinet fouilles volcan bibliotheque"),
  L("bibliotheque", "la bibliothèque", "À la bibliothèque, on emprunte des livres.", "ecole"),
  L("fouilles", "le champ de fouilles", "Au champ de fouilles, on cherche des objets très anciens.", "chantier laboratoire"),
  L("station", "la station spatiale", "La station spatiale tourne autour de la Terre, très haut dans le ciel.", "aeroport"),
  L("hopital", "l'hôpital", "À l'hôpital, on soigne les malades et les blessés.", "cabinet caserne clinique"),
  L("volcan", "le volcan", "Près du volcan, on écoute la terre trembler.", "laboratoire fouilles", "🌋"),
];
export const LIEU: Record<string, Lieu> = Object.fromEntries(LIEUX.map((l) => [l.id, l]));

// ---------- Les véhicules ----------
export interface Vehicule { id: string; nom: string; art: string; /** la question, quand on le montre : elle ne dit pas la réponse */ qui: string; dit: string; metier: string }
export const VEHICULES: Vehicule[] = [
  { id: "camion_pompiers", nom: "le grand camion rouge", art: "🚒", metier: "pompier", qui: "Regarde ce grand camion rouge. Qui monte dedans pour aller travailler ?", dit: "Dans ce grand camion, il y a des tuyaux et une très longue échelle." },
  { id: "camion_poubelle", nom: "le camion poubelle", art: "dechets/camion", metier: "eboueur", qui: "Regarde ce camion : il avale les sacs. Qui travaille avec lui ?", dit: "Le camion poubelle avale les sacs, et il les écrase." },
  { id: "voiture_police", nom: "la voiture de police", art: "🚓", metier: "policier", qui: "Regarde cette voiture, avec sa lumière sur le toit. Qui roule dedans ?", dit: "Cette voiture met sa sirène quand c'est urgent, pour passer la première." },
  { id: "ambulance", nom: "l'ambulance", art: "🚑", metier: "ambulancier", qui: "Regarde cette ambulance. Qui la conduit ?", dit: "Dans l'ambulance, il y a un lit pour le malade." },
  { id: "tracteur", nom: "le tracteur", art: "🚜", metier: "agriculteur", qui: "Regarde ce tracteur. Qui le conduit dans les champs ?", dit: "Le tracteur a de très grosses roues, pour ne pas s'enfoncer dans la terre." },
  { id: "avion", nom: "l'avion", art: "✈️", metier: "pilote", qui: "Regarde cet avion. Qui le fait voler ?", dit: "L'avion vole plus haut que les nuages." },
  { id: "train", nom: "le train", art: "🚂", metier: "conducteur", qui: "Tchou, tchou ! Regarde ce train. Qui le conduit ?", dit: "Le train suit les rails : il ne peut pas aller ailleurs." },
  { id: "bateau", nom: "le bateau de pêche", art: "bateau_peche", metier: "pecheur", qui: "Regarde ce bateau qui part en mer. Qui est à bord ?", dit: "Le bateau de pêche part souvent très tôt, quand tout le monde dort encore." },
  { id: "velo", nom: "le vélo jaune", art: "velo_facteur", metier: "facteur", qui: "Regarde ce vélo, avec ses deux grosses sacoches. Qui roule dessus ?", dit: "Sur ce vélo, il y a de grosses sacoches pour les lettres." },
  { id: "fusee", nom: "la fusée", art: "🚀", metier: "astronaute", qui: "Regarde cette fusée. Qui s'envole dedans ?", dit: "La fusée va si vite qu'elle quitte la Terre en quelques minutes." },
];
export const VEHICULE: Record<string, Vehicule> = Object.fromEntries(VEHICULES.map((v) => [v.id, v]));
/** « Que conduit-elle ? » ne se demande pas quand son nom le dit déjà (la conductrice de train, le pilote d'avion, l'ambulancier). */
export const VEHICULES_A_DEVINER = VEHICULES.filter((v) => !["train", "avion", "ambulance", "voiture_police", "camion_poubelle"].includes(v.id));
/** Deux véhicules dont on pourrait défendre l'un pour l'autre (les pompiers ont aussi des ambulances). */
export const vehiculesProches = (a: string, b: string) => a === b || [["camion_pompiers", "ambulance"], ["camion_pompiers", "voiture_police"], ["ambulance", "voiture_police"], ["avion", "fusee"]].some((g) => g.includes(a) && g.includes(b));

// ---------- Les chapeaux d'Octave ----------
export interface Chapeau { id: string; nom: string; metier: string; dit: string; /** pourquoi on le porte */ why: string; pas: string[]; /** une idée, quand « ce qui peut lui arriver » n'aide pas */ aide?: string; /** à garder pour quand l'enfant est à l'aise */ rare?: boolean }
const RECONNAITRE = "Il faut qu'on sache tout de suite qui il est.";
export const CHAPEAUX: Chapeau[] = [
  { id: "toque", nom: "la toque", metier: "cuisinier", dit: "Octave prépare le repas du restaurant.", why: "La toque empêche les cheveux de tomber dans la soupe.", pas: [], aide: "Pense à ce qui pourrait tomber dans la soupe." },
  { id: "casque-pompier", nom: "le casque de pompier", metier: "pompier", dit: "Octave va éteindre un incendie.", why: "Le casque de pompier protège de la chaleur et des chocs.", pas: ["casque-argent", "casque-chantier"] },
  { id: "casque-chantier", nom: "le casque de chantier", metier: "macon", dit: "Octave construit le mur d'une maison.", why: "Le casque de chantier protège la tête si quelque chose tombe.", pas: ["casque-pompier", "suroit"] },
  { id: "casquette-police", nom: "la casquette de police", metier: "policier", dit: "Octave arrête les voitures, pour faire traverser les enfants.", why: "Avec cette casquette, on voit tout de suite qu'il est de la police.", pas: ["casquette-pilote", "casquette-train"], aide: RECONNAITRE },
  { id: "casquette-pilote", nom: "la casquette de pilote", metier: "pilote", dit: "Octave va faire décoller un avion.", why: "Avec cette casquette, les passagers savent que c'est lui, le pilote.", pas: ["casquette-police", "casquette-train", "casque-astronaute"], aide: RECONNAITRE },
  { id: "chapeau-paille", nom: "le chapeau de paille", metier: "jardinier", dit: "Octave arrose son jardin, en plein soleil.", why: "Le chapeau de paille fait de l'ombre sur la tête.", pas: ["chapeau-brousse", "voile", "suroit"] },
  { id: "voile", nom: "le chapeau avec un voile", metier: "apiculteur", dit: "Octave ouvre une ruche, pour prendre un peu de miel.", why: "Le voile protège des piqûres d'abeilles.", pas: ["casque-astronaute"], rare: true },
  { id: "casque-astronaute", nom: "le casque d'astronaute", metier: "astronaute", dit: "Octave sort de sa fusée, tout là-haut dans l'espace.", why: "Dans l'espace, il n'y a pas d'air : ce casque permet de respirer.", pas: [] },
  { id: "suroit", nom: "le grand chapeau jaune", metier: "pecheur", dit: "Octave part à la pêche, sous la pluie.", why: "Ce chapeau jaune s'appelle un suroît : la pluie et les vagues glissent dessus.", pas: ["chapeau-paille", "chapeau-brousse", "casque-chantier"], rare: true },
  { id: "casque-argent", nom: "le casque argenté", metier: "volcanologue", dit: "Octave s'approche de la lave brûlante.", why: "Le casque argenté renvoie la chaleur, comme un miroir.", pas: ["casque-pompier", "casque-chantier"], rare: true },
  { id: "chapeau-brousse", nom: "le chapeau d'explorateur", metier: "archeologue", dit: "Octave cherche un trésor très ancien, dans le sable.", why: "Ce grand chapeau protège du soleil, toute la journée.", pas: ["chapeau-paille", "voile", "casque-chantier"], rare: true },
  { id: "casquette-train", nom: "la casquette de conducteur", metier: "conducteur", dit: "Tchou, tchou ! Octave fait avancer le train.", why: "Avec cette casquette, tout le monde sait qu'il conduit le train.", pas: ["casquette-police", "casquette-pilote"], aide: RECONNAITRE },
];
export const CHAPEAU: Record<string, Chapeau> = Object.fromEntries(CHAPEAUX.map((c) => [c.id, c]));

// ---------- Dans l'ordre ----------
export interface Suite { id: string; question: string; /** les images de plusieurs suites ne se mélangent pas quand elles sont du même genre */ genre: string; etapes: { art: string; dit: string }[]; /** avec trois images seulement, celle qu'on enlève */ enlever: number; fin: string }
const S = (id: string, genre: string, question: string, enlever: number, fin: string, ...e: [string, string][]): Suite => ({ id, genre, question, enlever, fin, etapes: e.map(([art, dit]) => ({ art, dit })) });
export const SUITES: Suite[] = [
  S("pain", "manger", "Comment fait-on du pain ?", 2, "Et voilà du bon pain !", ["champ_ble", "Le blé pousse dans le champ."], ["moulin", "Au moulin, on écrase le blé : ça fait de la farine."], ["pate", "On mélange la farine et l'eau : ça fait une pâte."], ["pain_four", "On cuit la pâte dans le four."]),
  S("lettre", "partir", "Comment une lettre arrive-t-elle chez mamie ?", 2, "Mamie a bien reçu la lettre !", ["ecrire_lettre", "Tu écris une lettre."], ["boite_jaune", "Tu mets la lettre dans la boîte jaune."], ["velo_facteur", "Le facteur apporte la lettre à vélo."], ["💌", "Mamie ouvre la lettre."]),
  S("maison", "fabriquer", "Comment construit-on une maison ?", 1, "La maison est finie !", ["plan", "On dessine le plan."], ["fondations", "On creuse un grand trou dans la terre."], ["murs", "On monte les murs, brique après brique."], ["🏡", "On pose le toit : on peut habiter dans la maison."]),
  S("fromage", "manger", "Comment fait-on du fromage ?", 2, "Et voilà du bon fromage !", ["🐄", "La vache mange de l'herbe."], ["bidon_lait", "La vache donne du lait."], ["moule_fromage", "Le lait devient épais, et on le met dans un moule."], ["🧀", "On attend un peu, et le fromage est prêt."]),
  S("pull", "habits", "Comment fait-on un pull en laine ?", 1, "Voilà un pull bien chaud !", ["🐑", "Le mouton a beaucoup de laine."], ["tonte", "On coupe la laine du mouton, comme chez le coiffeur."], ["🧶", "Avec la laine, on fait du fil, et de grosses pelotes."], ["dechets/pull", "On tricote le pull."]),
  S("miel", "manger", "D'où vient le miel ?", 1, "Merci, les abeilles !", ["abeille_fleur", "L'abeille boit le jus sucré des fleurs."], ["cadre_miel", "Dans la ruche, les abeilles fabriquent le miel."], ["extracteur", "On fait tourner les cadres de miel très vite, et le miel coule."], ["🍯", "On met le miel dans des pots."]),
  S("livre", "fabriquer", "Comment fait-on un livre ?", 1, "Bonne lecture !", ["histoire", "On écrit l'histoire."], ["illustrer", "On dessine les images."], ["imprimerie", "Une grosse machine imprime les pages."], ["📚", "Les livres sont prêts à être lus."]),
  S("chaise", "bois", "Comment fait-on une chaise en bois ?", 1, "Et maintenant, assieds-toi !", ["🌳", "L'arbre grandit dans la forêt."], ["🪵", "On coupe l'arbre."], ["planches", "On scie le bois : ça fait des planches."], ["🪑", "Avec les planches, on fabrique la chaise."]),
  S("robe", "habits", "Comment fait-on une robe ?", 1, "Quelle jolie robe !", ["tissu", "On choisit un joli tissu."], ["patron", "On coupe les morceaux de tissu."], ["machine_coudre", "On coud les morceaux de tissu ensemble."], ["👗", "On peut enfiler la robe."]),
  S("soupe", "manger", "Comment fait-on une soupe de carottes ?", 2, "Miam, la bonne soupe !", ["semer", "On sème des graines."], ["carottes_terre", "Les carottes poussent sous la terre."], ["legumes_coupes", "On lave les carottes, et on les coupe."], ["🍲", "On fait cuire la soupe dans la marmite."]),
  S("incendie", "partir", "Que font les pompiers, quand il y a le feu ?", 2, "Bravo, les pompiers !", ["alarme", "L'alarme sonne."], ["🚒", "Les pompiers partent en camion."], ["arroser_feu", "Les pompiers arrosent le feu."], ["feu_eteint", "Le feu est éteint."]),
  S("avion", "partir", "Comment se passe un voyage en avion ?", 2, "Bonnes vacances !", ["🧳", "On prépare sa valise."], ["🛫", "L'avion décolle."], ["✈️", "L'avion vole au-dessus des nuages."], ["🛬", "L'avion se pose : on est arrivé."]),
  S("poisson", "manger", "Comment le poisson arrive-t-il dans ton assiette ?", 2, "Bon appétit !", ["bateau_peche", "Le bateau part en mer."], ["filet", "On attrape des poissons dans le filet."], ["poissonnerie", "On vend les poissons au marché."], ["poisson_assiette", "On mange le poisson."]),
];
export const SUITE: Record<string, Suite> = Object.fromEntries(SUITES.map((s) => [s.id, s]));

// ---------- Les secours ----------
export type Service = "pompiers" | "samu" | "police" | "europe";
export const SERVICES: Record<Service, { nom: string; metier: string | null; numero: string; dit: string; numeroDit: string }> = {
  pompiers: { nom: "les pompiers", metier: "pompier", numero: "18", dit: "Les pompiers éteignent le feu, et ils sauvent les gens.", numeroDit: "Le numéro des pompiers, c'est le 18." },
  samu: { nom: "le SAMU", metier: "ambulancier", numero: "15", dit: "Le SAMU, ce sont des docteurs qui arrivent très vite.", numeroDit: "Le numéro du SAMU, c'est le 15." },
  police: { nom: "la police", metier: "policier", numero: "17", dit: "La police protège les gens, et elle arrête les voleurs.", numeroDit: "Le numéro de la police, c'est le 17." },
  europe: { nom: "les secours", metier: null, numero: "112", dit: "Le 112 marche partout en Europe.", numeroDit: "Le numéro qui marche dans toute l'Europe, c'est le 112." },
};
export interface Situation { id: string; art: string; dit: string; service: Service; /** ceux qui viendraient peut-être aussi : jamais proposés comme une erreur */ aussi?: Service[] }
export const SITUATIONS: Situation[] = [
  { id: "feu_maison", art: "feu_maison", dit: "La maison du voisin est en feu !", service: "pompiers" },
  { id: "feu_foret", art: "feu_foret", dit: "Il y a le feu dans la forêt !", service: "pompiers" },
  { id: "feu_voiture", art: "feu_voiture", dit: "Une voiture a pris feu !", service: "pompiers" },
  { id: "feu_poubelle", art: "feu_poubelle", dit: "Une poubelle brûle dans la rue !", service: "pompiers" },
  { id: "feu_cuisine", art: "feu_cuisine", dit: "Il y a le feu dans la cuisine !", service: "pompiers" },
  { id: "tombee", art: "tombee", dit: "Une dame est tombée. Elle a les yeux fermés, et elle ne répond pas.", service: "samu", aussi: ["pompiers"] },
  { id: "poitrine", art: "poitrine", dit: "Un monsieur a très mal dans la poitrine.", service: "samu", aussi: ["pompiers"] },
  { id: "naissance", art: "naissance", dit: "Le bébé de la voisine va naître, là, tout de suite !", service: "samu", aussi: ["pompiers"] },
  { id: "produit_bu", art: "produit_bu", dit: "Quelqu'un a bu du produit pour laver le sol !", service: "samu", aussi: ["pompiers"] },
  { id: "velo_tombe", art: "velo_tombe", dit: "Un monsieur est tombé de vélo. Il a très mal, et il ne peut plus se lever.", service: "samu", aussi: ["pompiers"] },
  { id: "vitre_cassee", art: "vitre_cassee", dit: "Un voleur casse la vitre du magasin !", service: "police" },
  { id: "porte_forcee", art: "porte_forcee", dit: "Quelqu'un casse la porte du voisin, pour entrer chez lui !", service: "police" },
  { id: "sac_vole", art: "sac_vole", dit: "Un voleur a pris le sac d'une dame, et il s'enfuit !", service: "police" },
  { id: "voiture_volee", art: "voiture_volee", dit: "Un voleur part avec la voiture du voisin !", service: "police" },
  { id: "camping", art: "feu_camping", dit: "Tu es en vacances en Espagne. Une tente a pris feu !", service: "europe" },
  { id: "vacances", art: "tombee", dit: "Tu es en vacances en Italie. Une dame est tombée, et elle ne répond pas.", service: "europe" },
];
export const SITUATION: Record<string, Situation> = Object.fromEntries(SITUATIONS.map((s) => [s.id, s]));

// ---------- Les bons réflexes ----------
interface Choix { art: string; nom: string; /** pourquoi ce n'est pas le bon geste */ non?: string }
export interface Reflexe { id: string; question: string; bon: Choix; faux: Choix[]; oui: string; aide: string; /** ce dont parle la question, à voir */ montre?: { art: string; nom: string } }
const X = (art: string, nom: string, non?: string): Choix => ({ art, nom, ...(non ? { non } : {}) });
export const REFLEXES: Reflexe[] = [
  { id: "feu", question: "Il y a le feu dans la maison. Que fais-tu ?", bon: X("maman", "Je préviens un adulte"), faux: [X("🛏️", "Je me cache sous le lit", "Surtout pas ! Si tu te caches, personne ne te trouve."), X("🪣", "J'éteins le feu moi-même", "C'est trop dangereux : le feu, c'est pour les pompiers.")], oui: "Tu préviens un adulte, et vous sortez vite. S'il n'y a pas d'adulte, tu sors quand même, et tu appelles à l'aide.", aide: "Qui peut t'aider à sortir ?" },
  { id: "fumee", question: "Il y a beaucoup de fumée. Comment avances-tu ?", bon: X("quatre_pattes", "À quatre pattes"), faux: [X("debout_fumee", "Debout", "La fumée monte : en haut, on respire mal.")], oui: "Près du sol, il y a moins de fumée : on respire mieux.", aide: "La fumée monte vers le plafond." },
  { id: "ascenseur", question: "Il y a le feu chez toi, et toute la famille sort. Par où descendez-vous ?", bon: X("escalier", "Par l'escalier"), faux: [X("🛗", "Par l'ascenseur", "Jamais l'ascenseur, quand il y a le feu : il peut rester bloqué.")], oui: "On descend par l'escalier : l'ascenseur peut rester bloqué.", aide: "Et si l'ascenseur s'arrêtait en route ?" },
  { id: "dire", question: "Tu appelles les secours. Que leur dis-tu ?", bon: X("dire_nom", "Mon nom, et où je suis"), faux: [X("dire_gateau", "Ce que j'ai mangé", "Les secours ont surtout besoin de savoir où venir.")], oui: "Tu dis ton nom, où tu es, et ce qui se passe.", aide: "De quoi ont-ils besoin, pour te trouver ?" },
  { id: "raccrocher", question: "Tu as tout expliqué aux secours. Que fais-tu maintenant ?", bon: X("ecouter", "J'écoute encore"), faux: [X("raccrocher", "Je raccroche vite", "Attends ! Ils ont peut-être encore une question.")], oui: "On raccroche seulement quand les secours le disent.", aide: "Qui décide que l'appel est fini : toi, ou les secours ?" },
  { id: "bobo", question: "Tu as une petite égratignure au genou. De quoi as-tu besoin ?", bon: X("🩹", "D'un pansement"), faux: [X("🚒", "Des pompiers", "Pour un tout petit bobo, on ne dérange pas les pompiers.")], oui: "On lave la peau avec de l'eau, on met un pansement, et ça va déjà mieux.", aide: "Est-ce que c'est grave ?" },
  { id: "jouer", question: "Tu veux jouer aux pompiers. Quel téléphone prends-tu ?", bon: X("telephone_jouet", "Le téléphone en jouet"), faux: [X("📱", "Le vrai téléphone", "Pendant que tu joues, quelqu'un a peut-être vraiment besoin des pompiers.")], oui: "Pour jouer, on prend un jouet. Le vrai téléphone, c'est pour les vrais dangers.", aide: "Pour jouer, on fait semblant." },
  { id: "perdu", question: "Dans un grand magasin, tu ne vois plus tes parents. Que fais-tu ?", bon: X("vendeuse", "Je demande à la vendeuse"), faux: [X("🚪", "Je sors du magasin", "Reste dans le magasin : on te cherche déjà !")], oui: "Tu restes dans le magasin, et la vendeuse appelle tes parents.", aide: "Qui travaille dans ce magasin ?" },
  { id: "medicament", montre: { art: "dechets/medicaments", nom: "Des médicaments" }, question: "Tu trouves un médicament par terre. Que fais-tu ?", bon: X("papa", "Je le montre à un adulte"), faux: [X("😋", "Je le goûte", "Surtout pas ! Un médicament, ce n'est pas un bonbon : il peut rendre très malade.")], oui: "Un adulte le range en hauteur, loin des enfants.", aide: "Un médicament, ce n'est pas un bonbon." },
  { id: "brulure", question: "Tu t'es brûlé la main. Que fais-tu tout de suite ?", bon: X("eau_fraiche", "Je la mets sous l'eau fraîche"), faux: [X("🧈", "Je mets du beurre", "Jamais de beurre sur une brûlure : il faut de l'eau fraîche, pour la refroidir.")], oui: "On laisse couler l'eau fraîche longtemps, et on appelle un adulte.", aide: "Ta main est toute chaude : il faut la refroidir." },
  { id: "sirene", montre: { art: "🚑", nom: "Une ambulance" }, question: "Une ambulance arrive, avec sa sirène. Que fait la voiture rouge ?", bon: X("voiture_cote", "Elle se met sur le côté"), faux: [X("voiture_folle", "Elle roule plus vite", "L'ambulance ne pourrait pas passer !")], oui: "Tout le monde la laisse passer : quelqu'un a besoin d'elle.", aide: "L'ambulance a besoin de toute la place." },
  { id: "alarme", montre: { art: "alarme", nom: "L'alarme du feu" }, question: "À l'école, l'alarme du feu sonne. Que fais-tu ?", bon: X("rang", "Je sors avec la classe"), faux: [X("🎒", "Je cherche mon cartable", "On laisse tout ! On viendra le chercher après.")], oui: "On sort tous ensemble, sans courir, et on laisse ses affaires.", aide: "La maîtresse a besoin de compter tout le monde, dehors." },
  { id: "adresse", question: "Que peux-tu apprendre par cœur, pour que les secours te trouvent ?", bon: X("adresse", "Mon adresse"), faux: [X("🎵", "Une chanson", "C'est joli, une chanson, mais elle ne dit pas où tu habites.")], oui: "Ta ville, ta rue et ton numéro : avec ça, les secours te trouvent.", aide: "Ils veulent savoir où tu habites." },
  { id: "allumettes", montre: { art: "allumettes", nom: "Une boîte d'allumettes" }, question: "Tu trouves une boîte d'allumettes. Que fais-tu ?", bon: X("maman", "Je la donne à un adulte"), faux: [X("🔥", "J'en allume une", "Avec une seule allumette, toute une maison peut brûler.")], oui: "Les allumettes, c'est seulement pour les adultes.", aide: "Est-ce que c'est un jouet ?" },
];
export const REFLEXE: Record<string, Reflexe> = Object.fromEntries(REFLEXES.map((r) => [r.id, r]));

// ---------- Tirer un exercice ----------
/** Autant de femmes que d'hommes, à une personne près : le genre de chacun, dans l'ordre des places. */
export function genres(r: Rng, n: number): Genre[] {
  const premier: Genre = r.next() < 0.5 ? "f" : "h", autre: Genre = premier === "f" ? "h" : "f";
  return r.shuffle(Array.from({ length: n }, (_, i) => (i % 2 ? autre : premier)));
}
/** Les métiers que l'enfant peut rencontrer : ceux de son rang, et les plus connus. */
export const jusqua = (rang: number) => METIERS.filter((m) => m.rang <= rang);
/** n métiers, dont `bon` ; aucun autre ne pourrait se défendre à sa place. ok : une condition de plus. */
export function tirerMetiers(r: Rng, bon: string, n: number, rang: number, ok: (id: string) => boolean = () => true): string[] {
  const out = [bon];
  for (const m of r.shuffle(jusqua(Math.max(rang, METIER[bon].rang)))) if (out.length < n && !out.includes(m.id) && !proches(bon, m.id) && ok(m.id)) out.push(m.id);
  return out;
}
/** Les outils d'autres métiers, à proposer à côté de `bon` : aucun ne sert à ce métier, ni au même usage. */
export function tirerOutils(r: Rng, metier: string, bon: string, n: number, rang: number): string[] {
  const out = [bon], de = r.shuffle(jusqua(rang).filter((m) => !proches(metier, m.id)));
  for (const m of de) {
    if (out.length >= n) break;
    const libres = m.outils.filter((o) => !seSert(metier, o) && !out.some((x) => memeUsage(x, o)));
    if (libres.length) out.push(r.pick(libres));
  }
  return out;
}
/** Trois métiers et un outil pour chacun : chaque outil ne va qu'à un seul des trois. */
export function tirerRendre(r: Rng, rang: number, n = 3): { metier: string; outil: string }[] {
  for (let essai = 0; essai < 200; essai++) {
    const trois = r.shuffle(jusqua(rang)).slice(0, n);
    if (trois.some((a, i) => trois.some((b, j) => i < j && proches(a.id, b.id)))) continue;
    const paires = trois.map((m) => ({ metier: m.id, outils: m.outils.filter((o) => trois.every((x) => x.id === m.id || !seSert(x.id, o))) }));
    if (paires.some((p) => !p.outils.length)) continue;
    const choisis = paires.map((p) => ({ metier: p.metier, outil: r.pick(p.outils) }));
    if (choisis.every((a, i) => choisis.every((b, j) => i === j || !memeUsage(a.outil, b.outil)))) return choisis;
  }
  return [{ metier: "boulanger", outil: "four" }, { metier: "coiffeur", outil: "peigne" }, { metier: "facteur", outil: "sacoche" }].slice(0, n);
}
/** Trois métiers qui travaillent dans trois lieux bien différents. */
export function tirerRamener(r: Rng, rang: number, n = 3): string[] {
  const possibles = jusqua(rang).filter((m) => m.lieu);
  for (let essai = 0; essai < 200; essai++) {
    const l = r.shuffle(possibles).slice(0, n);
    if (l.every((a, i) => l.every((b, j) => i === j || (!proches(a.id, b.id) && !LIEU[a.lieu!].pas.includes(b.lieu!))))) return l.map((m) => m.id);
  }
  return ["boulanger", "coiffeur", "maitre"].slice(0, n);
}
/** Les métiers qui ont assez d'objets à eux pour cacher un intrus parmi quatre. */
export const POUR_INTRUS = METIERS.filter((m) => m.outils.length >= 3);
/** Trois objets de ce métier, et un qui n'est pas à lui. */
export function tirerIntrus(r: Rng, metier: string, rang: number): { objets: string[]; intrus: string } {
  const siens = r.shuffle(METIER[metier].outils).slice(0, 3);
  const autres = jusqua(rang).filter((m) => !proches(metier, m.id)).flatMap((m) => m.outils).filter((o) => !seSert(metier, o) && !siens.some((x) => memeUsage(x, o)));
  const intrus = r.pick(autres);
  return { objets: r.shuffle([...siens, intrus]), intrus };
}
/** Des images de plusieurs histoires qui se ressemblent trop : l'une pourrait se défendre à la place de l'autre. */
const SE_RESSEMBLENT: string[][] = [["ecrire_lettre", "histoire", "illustrer", "plan", "patron"], ["🐄", "🐑"], ["🌳", "semer", "champ_ble", "carottes_terre"], ["velo_facteur", "bateau_peche", "✈️", "🚒"], ["legumes_coupes", "patron", "tonte"], ["pate", "moule_fromage", "🍲", "pain_four"], ["💌", "📚"], ["murs", "planches"], ["tissu", "🧶"]];
export const seRessemblent = (a: string, b: string) => a === b || SE_RESSEMBLENT.some((g) => g.includes(a) && g.includes(b));
/** Pour l'image qui manque : deux images d'autres suites, d'un autre genre, qui ne pourraient pas la remplacer. */
export function tirerManque(r: Rng, suite: string, trou: number, n = 3): string[] {
  const s = SUITE[suite], out = [s.etapes[trou].art], ici = new Set(s.etapes.map((e) => e.art));
  for (const x of r.shuffle(SUITES.filter((y) => y.genre !== s.genre))) { if (out.length >= n) break; const libres = x.etapes.filter((e) => !ici.has(e.art) && !out.some((o) => seRessemblent(o, e.art))); if (libres.length) out.push(r.pick(libres).art); }
  return out;
}
/** Ce que dit une image, dans quelque suite qu'elle soit. */
export const ditImage = (art: string, suite?: string) => (suite ? SUITE[suite].etapes.find((e) => e.art === art)?.dit : undefined) ?? SUITES.flatMap((s) => s.etapes).find((e) => e.art === art)!.dit;
