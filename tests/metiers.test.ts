// Les métiers d'Octave (livraison 6, lot 7) : qui fait quoi, avec quels outils, où, dans quel ordre, et qui appeler. Ce qui se défend n'est
// jamais compté comme une erreur, et chaque question montre autant de femmes que d'hommes.
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
setDefaultTimeout(60000); // des milliers de tirages : plus de cinq secondes sur une machine lente
import { makeRng } from "../src/core";
import {
  CHAPEAU, CHAPEAUX, LIEU, LIEUX, METIER, METIERS, OUTIL, OUTILS, POUR_INTRUS, REFLEXE, REFLEXES, SERVICES, SITUATION, SITUATIONS, SUITE, SUITES, VEHICULE, VEHICULES, VEHICULES_A_DEVINER, aQui, ditImage, genreDe, jusqua, memeUsage, metierDe, nomDe, perso, phraseDe, proches, seRessemblent, seSert, sertA, vehiculesProches, type Service,
} from "../src/metiers";
import { imageImagier } from "../src/imagier";
import { ELEMENTS } from "../src/illustrations";

const aImage = (art: string) => (imageImagier(art) ? true : !!ELEMENTS[art.includes("/") ? art : `metiers/${art}`]);

describe("ce que sait Octave", () => {
  test("trente-trois métiers, du plus connu au moins connu ; chacun au féminin et au masculin, avec ses deux images", () => {
    expect([METIERS.length, new Set(METIERS.map((m) => m.id)).size]).toEqual([33, 33]);
    expect([1, 2, 3].map((n) => METIERS.filter((m) => m.rang === n).length)).toEqual([12, 10, 11]);
    // les douze métiers du plan validé, et les deux qu'on y ajoutait
    for (const id of ["boulanger", "pompier", "eboueur", "facteur", "docteur", "maitre", "cuisinier", "agriculteur", "coiffeur", "macon", "policier", "pilote"]) expect([id, METIER[id].rang]).toEqual([id, 1]);
    for (const id of ["astronaute", "volcanologue"]) expect([id, !!METIER[id]]).toEqual([id, true]);
    for (const m of METIERS) {
      expect([m.id, m.h]).toEqual([m.id, expect.stringMatching(/^(le |l')/)]); expect([m.id, m.f]).toEqual([m.id, expect.stringMatching(/^(la |l')/)]);
      for (const g of ["f", "h"] as const) expect([m.id, g, !!ELEMENTS[`metiers/${perso(m.id, g)}`]]).toEqual([m.id, g, true]);
      expect(m.besoin).toMatch(/^[A-ZÀÉÎ].* \?$/); expect(m.fait).toMatch(/^[a-zéê]/);
    }
    expect(nomDe("boulanger-f")).toBe("la boulangère"); expect(phraseDe("facteur-f")).toBe("La factrice apporte les lettres et les colis."); expect(phraseDe("eboueur-h")).toBe("L'éboueur ramasse les poubelles dans les rues.");
  });
  test("le nom de chacun, au féminin et au masculin, écrit ici une deuxième fois", () => {
    const NOMS = "la boulangère le boulanger, la pompière le pompier, l'éboueuse l'éboueur, la factrice le facteur, la docteure le docteur, la maîtresse le maître, la cuisinière le cuisinier, l'agricultrice l'agriculteur, la coiffeuse le coiffeur, la maçonne le maçon, la policière le policier, la pilote d'avion le pilote d'avion, la vétérinaire le vétérinaire, la dentiste le dentiste, la jardinière le jardinier, la mécanicienne le mécanicien, la plombière le plombier, la menuisière le menuisier, la peintre le peintre, la pêcheuse le pêcheur, la photographe le photographe, la conductrice de train le conducteur de train, l'apicultrice l'apiculteur, l'architecte l'architecte, la couturière le couturier, l'électricienne l'électricien, la fleuriste le fleuriste, la chercheuse le chercheur, la bibliothécaire le bibliothécaire, l'archéologue l'archéologue, l'astronaute l'astronaute, l'ambulancière l'ambulancier, la volcanologue le volcanologue";
    expect(METIERS.map((m) => `${m.f} ${m.h}`)).toEqual(NOMS.split(", "));
  });
  test("chaque outil, chaque lieu, chaque véhicule est à un seul métier, et a son image", () => {
    for (const o of OUTILS) {
      expect([o.id, METIERS.filter((m) => m.outils.includes(o.id)).length]).toEqual([o.id, o.id === "echelle" ? 2 : 1]);
      expect([o.id, aImage(o.art)]).toEqual([o.id, true]); expect(o.nom).toMatch(/^(le |la |les |l')/); for (const x of o.aussi) expect([o.id, x, !!METIER[x], METIER[x].outils.includes(o.id)]).toEqual([o.id, x, true, false]);
      expect(sertA(o.id)).toMatch(o.pl ? / servent à / : / sert à /); expect([o.id, !!o.pl]).toEqual([o.id, o.nom.startsWith("les ")]);
    }
    for (const l of LIEUX) { expect([l.id, METIERS.filter((m) => m.lieu === l.id).length, aImage(l.art)]).toEqual([l.id, 1, true]); for (const x of l.pas) expect([l.id, x, !!LIEU[x]]).toEqual([l.id, x, true]); }
    for (const v of VEHICULES) { expect([v.id, METIER[v.metier].vehicule, aImage(v.art)]).toEqual([v.id, v.id, true]); }
    for (const m of METIERS) for (const o of m.outils) expect([m.id, o, !!OUTIL[o]]).toEqual([m.id, o, true]);
    expect(sertA("ciseaux")).toBe("Les ciseaux servent à couper bien droit."); expect(sertA("equerre")).toBe("L'équerre sert à tracer des coins bien droits.");
  });
  // Relus un à un (deux relectures indépendantes) : une réponse juste comptée fausse est la pire erreur de cette activité.
  test("qui se sert de quoi, relu une deuxième fois : à qui est l'outil | qui pourrait aussi s'en servir", () => {
    const QUI: Record<string, string> = {
      four: "boulanger | cuisinier",
      rouleau: "boulanger | cuisinier",
      pelle_pain: "boulanger | cuisinier macon jardinier archeologue agriculteur eboueur menuisier",
      farine: "boulanger | cuisinier agriculteur",
      lance: "pompier | jardinier eboueur agriculteur",
      extincteur: "pompier | cuisinier mecanicien policier ambulancier pilote conducteur chercheur",
      echelle: "pompier peintre | electricien jardinier macon menuisier bibliothecaire eboueur architecte plombier archeologue agriculteur photographe",
      bac: "eboueur | jardinier cuisinier macon maitre",
      pince: "eboueur | jardinier cuisinier plombier electricien mecanicien",
      lettres: "facteur | maitre",
      sacoche: "facteur | docteur plombier photographe maitre electricien policier",
      colis: "facteur | fleuriste couturier",
      stethoscope: "docteur | veterinaire ambulancier pompier dentiste",
      thermometre: "docteur | veterinaire ambulancier pompier chercheur cuisinier volcanologue boulanger",
      pansement: "docteur | veterinaire ambulancier pompier maitre dentiste",
      vaccin: "docteur | veterinaire ambulancier chercheur dentiste pompier",
      tableau: "maitre | architecte chercheur peintre",
      cahiers: "maitre | bibliothecaire",
      marmite: "cuisinier | agriculteur",
      poele: "cuisinier | ",
      louche: "cuisinier | ",
      fouet: "cuisinier | boulanger",
      paille: "agriculteur | jardinier veterinaire macon",
      fourche: "agriculteur | jardinier",
      bidon_lait: "agriculteur | cuisinier boulanger veterinaire",
      graines: "agriculteur | jardinier fleuriste",
      ciseaux: "coiffeur | couturier fleuriste maitre jardinier architecte docteur ambulancier cuisinier facteur veterinaire bibliothecaire electricien menuisier pecheur",
      peigne: "coiffeur | veterinaire",
      seche_cheveux: "coiffeur | ",
      brosse: "coiffeur | veterinaire",
      briques: "macon | architecte",
      truelle: "macon | archeologue jardinier",
      betonniere: "macon | ",
      sifflet: "policier | maitre conducteur",
      insigne: "policier | pilote conducteur pompier",
      baton: "policier | pilote pompier ambulancier conducteur eboueur",
      manche: "pilote | ",
      tableau_bord: "pilote | conducteur astronaute mecanicien policier ambulancier pompier agriculteur eboueur pecheur",
      casque_audio: "pilote | conducteur astronaute photographe chercheur volcanologue policier macon menuisier jardinier agriculteur",
      collerette: "veterinaire | couturier",
      caisse_chat: "veterinaire | ",
      miroir_dent: "dentiste | coiffeur",
      fauteuil: "dentiste | coiffeur docteur",
      dentier: "dentiste | maitre",
      arrosoir: "jardinier | fleuriste agriculteur",
      rateau: "jardinier | agriculteur eboueur macon",
      brouette: "jardinier | macon agriculteur archeologue eboueur",
      secateur: "jardinier | fleuriste agriculteur",
      pneu: "mecanicien | agriculteur eboueur pompier",
      cle: "mecanicien | plombier electricien menuisier conducteur pilote agriculteur pompier astronaute pecheur eboueur",
      cric: "mecanicien | agriculteur eboueur pompier",
      robinet: "plombier | cuisinier jardinier coiffeur docteur dentiste veterinaire fleuriste",
      tuyaux: "plombier | macon mecanicien architecte",
      ventouse: "plombier | ",
      scie: "menuisier | jardinier macon plombier",
      planches: "menuisier | macon architecte",
      marteau: "menuisier | macon electricien plombier mecanicien archeologue volcanologue peintre architecte couturier docteur agriculteur jardinier astronaute",
      rabot: "menuisier | ",
      pot_peinture: "peintre | macon menuisier",
      rouleau_peinture: "peintre | macon menuisier",
      filet: "pecheur | ",
      canne: "pecheur | ",
      ancre: "pecheur | ",
      appareil: "photographe | volcanologue archeologue architecte policier chercheur astronaute",
      trepied: "photographe | volcanologue archeologue architecte chercheur",
      photos: "photographe | policier archeologue architecte chercheur",
      manette: "conducteur | pilote astronaute agriculteur macon",
      ruche: "apiculteur | agriculteur",
      enfumoir: "apiculteur | ",
      cadre_miel: "apiculteur | agriculteur",
      plan: "architecte | macon electricien plombier menuisier archeologue jardinier peintre",
      maquette: "architecte | macon menuisier archeologue maitre",
      equerre: "architecte | macon menuisier maitre couturier electricien plombier archeologue mecanicien peintre",
      aiguille: "couturier | docteur veterinaire dentiste ambulancier pecheur",
      machine_coudre: "couturier | ",
      bobine: "couturier | electricien pecheur",
      mannequin: "couturier | photographe coiffeur pompier ambulancier",
      ampoule: "electricien | photographe",
      prise: "electricien | coiffeur couturier",
      tournevis: "electricien | mecanicien plombier menuisier conducteur pilote macon astronaute photographe",
      bouquet: "fleuriste | jardinier",
      vase: "fleuriste | archeologue jardinier cuisinier",
      ruban: "fleuriste | couturier coiffeur boulanger",
      microscope: "chercheur | docteur volcanologue archeologue veterinaire",
      eprouvette: "chercheur | docteur volcanologue",
      loupe: "chercheur | archeologue volcanologue policier docteur couturier photographe",
      livres: "bibliothecaire | maitre architecte chercheur archeologue",
      rayon: "bibliothecaire | maitre menuisier boulanger fleuriste",
      chariot_livres: "bibliothecaire | maitre facteur",
      vase_ancien: "archeologue | fleuriste",
      pinceau_fouille: "archeologue | peintre maitre boulanger cuisinier architecte",
      tamis: "archeologue | macon jardinier boulanger cuisinier agriculteur",
      sachet: "astronaute | cuisinier",
      brancard: "ambulancier | pompier docteur",
      trousse: "ambulancier | pompier docteur policier maitre veterinaire astronaute pilote conducteur volcanologue archeologue pecheur",
      sismometre: "volcanologue | chercheur archeologue architecte",
      drone: "volcanologue | photographe policier pompier architecte agriculteur archeologue pilote",
    };
    expect(Object.fromEntries(OUTILS.map((o) => [o.id, `${aQui(o.id).join(" ")} | ${o.aussi.join(" ")}`]))).toEqual(QUI);
  });
  test("chaque dessin montre ce que dit son nom : il porte le nom de l'outil, sauf ceux-ci, qui viennent d'ailleurs", () => {
    const AUTRES: Record<string, string> = {
      outils: "extincteur 🧯, echelle 🪜, lettres ✉️, colis 📦, stethoscope 🩺, thermometre 🌡️, pansement 🩹, vaccin 💉, poele 🍳, ciseaux ✂️, peigne 🪮, briques 🧱, casque_audio 🎧, pneu volcan/roue, cle 🔧, robinet goutte/robinet_ferme, ventouse 🪠, scie 🪚, marteau 🔨, pot_peinture dechets/peinture, canne 🎣, ancre ⚓, appareil 📷, equerre 📐, aiguille 🪡, bobine 🧵, ampoule 💡, prise 🔌, tournevis 🪛, bouquet 💐, ruban 🎀, microscope 🔬, eprouvette 🧪, loupe 🔍, livres 📚, vase_ancien 🏺, sismometre volcan/sismometre, drone volcan/drone",
      lieux: "volcan 🌋", vehicules: "camion_pompiers 🚒, camion_poubelle dechets/camion, voiture_police 🚓, ambulance 🚑, tracteur 🚜, avion ✈️, train 🚂, bateau bateau_peche, velo velo_facteur, fusee 🚀", situations: "camping feu_camping, vacances tombee",
    };
    const ailleurs = (l: readonly { id: string; art: string }[]) => l.filter((x) => x.art !== x.id).map((x) => `${x.id} ${x.art}`).join(", ");
    expect({ outils: ailleurs(OUTILS), lieux: ailleurs(LIEUX), vehicules: ailleurs(VEHICULES), situations: ailleurs(SITUATIONS) }).toEqual(AUTRES as never);
  });
  test("où travaille chacun ; quel véhicule est à qui, et ce qu'on en dit", () => {
    expect(Object.fromEntries(METIERS.filter((m) => m.lieu).map((m) => [m.id, m.lieu!]))).toEqual({ boulanger: "boulangerie",  pompier: "caserne",  eboueur: "rue",  facteur: "poste",  docteur: "cabinet",  maitre: "ecole",  cuisinier: "restaurant",  agriculteur: "ferme",  coiffeur: "salon",  macon: "chantier",  policier: "commissariat",  pilote: "aeroport",  veterinaire: "clinique",  dentiste: "dentisterie",  jardinier: "jardin",  mecanicien: "garage",  menuisier: "menuiserie",  pecheur: "port",  photographe: "studio",  conducteur: "gare",  apiculteur: "rucher",  architecte: "bureau",  couturier: "couture",  fleuriste: "fleuristerie",  chercheur: "laboratoire",  bibliothecaire: "bibliotheque",  archeologue: "fouilles",  astronaute: "station",  ambulancier: "hopital",  volcanologue: "volcan"});
    expect(VEHICULES.map((v) => [v.id, v.metier, v.qui, v.dit])).toEqual([
      ["camion_pompiers", "pompier", "Regarde ce grand camion rouge. Qui monte dedans pour aller travailler ?", "Dans ce grand camion, il y a des tuyaux et une très longue échelle."],
      ["camion_poubelle", "eboueur", "Regarde ce camion : il avale les sacs. Qui travaille avec lui ?", "Le camion poubelle avale les sacs, et il les écrase."],
      ["voiture_police", "policier", "Regarde cette voiture, avec sa lumière sur le toit. Qui roule dedans ?", "Cette voiture met sa sirène quand c'est urgent, pour passer la première."],
      ["ambulance", "ambulancier", "Regarde cette ambulance. Qui la conduit ?", "Dans l'ambulance, il y a un lit pour le malade."],
      ["tracteur", "agriculteur", "Regarde ce tracteur. Qui le conduit dans les champs ?", "Le tracteur a de très grosses roues, pour ne pas s'enfoncer dans la terre."],
      ["avion", "pilote", "Regarde cet avion. Qui le fait voler ?", "L'avion vole plus haut que les nuages."],
      ["train", "conducteur", "Tchou, tchou ! Regarde ce train. Qui le conduit ?", "Le train suit les rails : il ne peut pas aller ailleurs."],
      ["bateau", "pecheur", "Regarde ce bateau qui part en mer. Qui est à bord ?", "Le bateau de pêche part souvent très tôt, quand tout le monde dort encore."],
      ["velo", "facteur", "Regarde ce vélo, avec ses deux grosses sacoches. Qui roule dessus ?", "Sur ce vélo, il y a de grosses sacoches pour les lettres."],
      ["fusee", "astronaute", "Regarde cette fusée. Qui s'envole dedans ?", "La fusée va si vite qu'elle quitte la Terre en quelques minutes."],
    ]);
    // « que conduit-elle ? » : jamais quand son nom le dit déjà
    expect(VEHICULES_A_DEVINER.map((v) => v.id)).toEqual(["camion_pompiers", "tracteur", "bateau", "velo", "fusee"]);
  });
  test("les histoires, image par image, dans l'ordre ; chaque phrase se comprend seule (elle sert aussi quand l'image vient d'une autre histoire)", () => {
    expect(SUITES.map((s) => [s.id, ...s.etapes.map((e) => `${e.art} : ${e.dit}`)])).toEqual([
      ["pain", "champ_ble : Le blé pousse dans le champ.", "moulin : Au moulin, on écrase le blé : ça fait de la farine.", "pate : On mélange la farine et l'eau : ça fait une pâte.", "pain_four : On cuit la pâte dans le four."],
      ["lettre", "ecrire_lettre : Tu écris une lettre.", "boite_jaune : Tu mets la lettre dans la boîte jaune.", "velo_facteur : Le facteur apporte la lettre à vélo.", "💌 : Mamie ouvre la lettre."],
      ["maison", "plan : On dessine le plan.", "fondations : On creuse un grand trou dans la terre.", "murs : On monte les murs, brique après brique.", "🏡 : On pose le toit : on peut habiter dans la maison."],
      ["fromage", "🐄 : La vache mange de l'herbe.", "bidon_lait : La vache donne du lait.", "moule_fromage : Le lait devient épais, et on le met dans un moule.", "🧀 : On attend un peu, et le fromage est prêt."],
      ["pull", "🐑 : Le mouton a beaucoup de laine.", "tonte : On coupe la laine du mouton, comme chez le coiffeur.", "🧶 : Avec la laine, on fait du fil, et de grosses pelotes.", "dechets/pull : On tricote le pull."],
      ["miel", "abeille_fleur : L'abeille boit le jus sucré des fleurs.", "cadre_miel : Dans la ruche, les abeilles fabriquent le miel.", "extracteur : On fait tourner les cadres de miel très vite, et le miel coule.", "🍯 : On met le miel dans des pots."],
      ["livre", "histoire : On écrit l'histoire.", "illustrer : On dessine les images.", "imprimerie : Une grosse machine imprime les pages.", "📚 : Les livres sont prêts à être lus."],
      ["chaise", "🌳 : L'arbre grandit dans la forêt.", "🪵 : On coupe l'arbre.", "planches : On scie le bois : ça fait des planches.", "🪑 : Avec les planches, on fabrique la chaise."],
      ["robe", "tissu : On choisit un joli tissu.", "patron : On coupe les morceaux de tissu.", "machine_coudre : On coud les morceaux de tissu ensemble.", "👗 : On peut enfiler la robe."],
      ["soupe", "semer : On sème des graines.", "carottes_terre : Les carottes poussent sous la terre.", "legumes_coupes : On lave les carottes, et on les coupe.", "🍲 : On fait cuire la soupe dans la marmite."],
      ["incendie", "alarme : L'alarme sonne.", "🚒 : Les pompiers partent en camion.", "arroser_feu : Les pompiers arrosent le feu.", "feu_eteint : Le feu est éteint."],
      ["avion", "🧳 : On prépare sa valise.", "🛫 : L'avion décolle.", "✈️ : L'avion vole au-dessus des nuages.", "🛬 : L'avion se pose : on est arrivé."],
      ["poisson", "bateau_peche : Le bateau part en mer.", "filet : On attrape des poissons dans le filet.", "poissonnerie : On vend les poissons au marché.", "poisson_assiette : On mange le poisson."],
    ]);
    for (const s of SUITES) for (const e of s.etapes) expect([e.dit, /^(Ils?|Elles?|Puis|Après|Ensuite) |\bdedans\b|^On (le |la |les |l'|en |y )/.test(e.dit)]).toEqual([e.dit, false]);
  });
  test("ce qu'on apprend pour la sécurité, mot pour mot : qui appeler, et les bons réflexes", () => {
    expect(SITUATIONS.map((s) => [s.id, s.service, s.dit])).toEqual([
      ["feu_maison", "pompiers", "La maison du voisin est en feu !"],
      ["feu_foret", "pompiers", "Il y a le feu dans la forêt !"],
      ["feu_voiture", "pompiers", "Une voiture a pris feu !"],
      ["feu_poubelle", "pompiers", "Une poubelle brûle dans la rue !"],
      ["feu_cuisine", "pompiers", "Il y a le feu dans la cuisine !"],
      ["tombee", "samu", "Une dame est tombée. Elle a les yeux fermés, et elle ne répond pas."],
      ["poitrine", "samu", "Un monsieur a très mal dans la poitrine."],
      ["naissance", "samu", "Le bébé de la voisine va naître, là, tout de suite !"],
      ["produit_bu", "samu", "Quelqu'un a bu du produit pour laver le sol !"],
      ["velo_tombe", "samu", "Un monsieur est tombé de vélo. Il a très mal, et il ne peut plus se lever."],
      ["vitre_cassee", "police", "Un voleur casse la vitre du magasin !"],
      ["porte_forcee", "police", "Quelqu'un casse la porte du voisin, pour entrer chez lui !"],
      ["sac_vole", "police", "Un voleur a pris le sac d'une dame, et il s'enfuit !"],
      ["voiture_volee", "police", "Un voleur part avec la voiture du voisin !"],
      ["camping", "europe", "Tu es en vacances en Espagne. Une tente a pris feu !"],
      ["vacances", "europe", "Tu es en vacances en Italie. Une dame est tombée, et elle ne répond pas."],
    ]);
    expect(REFLEXES.map((r) => [r.id, r.question, `${r.bon.art} : ${r.bon.nom}`, r.oui, ...r.faux.map((f) => `${f.art} : ${f.nom} → ${f.non}`)])).toEqual([
      ["feu", "Il y a le feu dans la maison. Que fais-tu ?", "maman : Je préviens un adulte", "Tu préviens un adulte, et vous sortez vite. S'il n'y a pas d'adulte, tu sors quand même, et tu appelles à l'aide.", "🛏️ : Je me cache sous le lit → Surtout pas ! Si tu te caches, personne ne te trouve.", "🪣 : J'éteins le feu moi-même → C'est trop dangereux : le feu, c'est pour les pompiers."],
      ["fumee", "Il y a beaucoup de fumée. Comment avances-tu ?", "quatre_pattes : À quatre pattes", "Près du sol, il y a moins de fumée : on respire mieux.", "debout_fumee : Debout → La fumée monte : en haut, on respire mal."],
      ["ascenseur", "Il y a le feu chez toi, et toute la famille sort. Par où descendez-vous ?", "escalier : Par l'escalier", "On descend par l'escalier : l'ascenseur peut rester bloqué.", "🛗 : Par l'ascenseur → Jamais l'ascenseur, quand il y a le feu : il peut rester bloqué."],
      ["dire", "Tu appelles les secours. Que leur dis-tu ?", "dire_nom : Mon nom, et où je suis", "Tu dis ton nom, où tu es, et ce qui se passe.", "dire_gateau : Ce que j'ai mangé → Les secours ont surtout besoin de savoir où venir."],
      ["raccrocher", "Tu as tout expliqué aux secours. Que fais-tu maintenant ?", "ecouter : J'écoute encore", "On raccroche seulement quand les secours le disent.", "raccrocher : Je raccroche vite → Attends ! Ils ont peut-être encore une question."],
      ["bobo", "Tu as une petite égratignure au genou. De quoi as-tu besoin ?", "🩹 : D'un pansement", "On lave la peau avec de l'eau, on met un pansement, et ça va déjà mieux.", "🚒 : Des pompiers → Pour un tout petit bobo, on ne dérange pas les pompiers."],
      ["jouer", "Tu veux jouer aux pompiers. Quel téléphone prends-tu ?", "telephone_jouet : Le téléphone en jouet", "Pour jouer, on prend un jouet. Le vrai téléphone, c'est pour les vrais dangers.", "📱 : Le vrai téléphone → Pendant que tu joues, quelqu'un a peut-être vraiment besoin des pompiers."],
      ["perdu", "Dans un grand magasin, tu ne vois plus tes parents. Que fais-tu ?", "vendeuse : Je demande à la vendeuse", "Tu restes dans le magasin, et la vendeuse appelle tes parents.", "🚪 : Je sors du magasin → Reste dans le magasin : on te cherche déjà !"],
      ["medicament", "Tu trouves un médicament par terre. Que fais-tu ?", "papa : Je le montre à un adulte", "Un adulte le range en hauteur, loin des enfants.", "😋 : Je le goûte → Surtout pas ! Un médicament, ce n'est pas un bonbon : il peut rendre très malade."],
      ["brulure", "Tu t'es brûlé la main. Que fais-tu tout de suite ?", "eau_fraiche : Je la mets sous l'eau fraîche", "On laisse couler l'eau fraîche longtemps, et on appelle un adulte.", "🧈 : Je mets du beurre → Jamais de beurre sur une brûlure : il faut de l'eau fraîche, pour la refroidir."],
      ["sirene", "Une ambulance arrive, avec sa sirène. Que fait la voiture rouge ?", "voiture_cote : Elle se met sur le côté", "Tout le monde la laisse passer : quelqu'un a besoin d'elle.", "voiture_folle : Elle roule plus vite → L'ambulance ne pourrait pas passer !"],
      ["alarme", "À l'école, l'alarme du feu sonne. Que fais-tu ?", "rang : Je sors avec la classe", "On sort tous ensemble, sans courir, et on laisse ses affaires.", "🎒 : Je cherche mon cartable → On laisse tout ! On viendra le chercher après."],
      ["adresse", "Que peux-tu apprendre par cœur, pour que les secours te trouvent ?", "adresse : Mon adresse", "Ta ville, ta rue et ton numéro : avec ça, les secours te trouvent.", "🎵 : Une chanson → C'est joli, une chanson, mais elle ne dit pas où tu habites."],
      ["allumettes", "Tu trouves une boîte d'allumettes. Que fais-tu ?", "maman : Je la donne à un adulte", "Les allumettes, c'est seulement pour les adultes.", "🔥 : J'en allume une → Avec une seule allumette, toute une maison peut brûler."],
    ]);
    expect(Object.values(SERVICES).map((s) => [s.nom, s.dit, s.numeroDit])).toEqual([
      ["les pompiers", "Les pompiers éteignent le feu, et ils sauvent les gens.", "Le numéro des pompiers, c'est le 18."], ["le SAMU", "Le SAMU, ce sont des docteurs qui arrivent très vite.", "Le numéro du SAMU, c'est le 15."],
      ["la police", "La police protège les gens, et elle arrête les voleurs.", "Le numéro de la police, c'est le 17."], ["les secours", "Le 112 marche partout en Europe.", "Le numéro qui marche dans toute l'Europe, c'est le 112."],
    ]);
    // aucun conseil ne vaut pour une fille ou pour un garçon seulement
    for (const x of REFLEXES) expect([x.id, /tout seul|perdue?\b/.test([x.question, x.oui, x.bon.nom, ...x.faux.map((f) => f.nom)].join(" "))]).toEqual([x.id, false]);
  });
  test("les chapeaux : pour quoi faire, et pourquoi", () => {
    expect(CHAPEAUX.map((c) => [c.id, c.metier, c.dit, c.why, c.aide ?? "", c.rare ? "rare" : ""])).toEqual([
      ["toque", "cuisinier", "Octave prépare le repas du restaurant.", "La toque empêche les cheveux de tomber dans la soupe.", "Pense à ce qui pourrait tomber dans la soupe.", ""],
      ["casque-pompier", "pompier", "Octave va éteindre un incendie.", "Le casque de pompier protège de la chaleur et des chocs.", "", ""],
      ["casque-chantier", "macon", "Octave construit le mur d'une maison.", "Le casque de chantier protège la tête si quelque chose tombe.", "", ""],
      ["casquette-police", "policier", "Octave arrête les voitures, pour faire traverser les enfants.", "Avec cette casquette, on voit tout de suite qu'il est de la police.", "Il faut qu'on sache tout de suite qui il est.", ""],
      ["casquette-pilote", "pilote", "Octave va faire décoller un avion.", "Avec cette casquette, les passagers savent que c'est lui, le pilote.", "Il faut qu'on sache tout de suite qui il est.", ""],
      ["chapeau-paille", "jardinier", "Octave arrose son jardin, en plein soleil.", "Le chapeau de paille fait de l'ombre sur la tête.", "", ""],
      ["voile", "apiculteur", "Octave ouvre une ruche, pour prendre un peu de miel.", "Le voile protège des piqûres d'abeilles.", "", "rare"],
      ["casque-astronaute", "astronaute", "Octave sort de sa fusée, tout là-haut dans l'espace.", "Dans l'espace, il n'y a pas d'air : ce casque permet de respirer.", "", ""],
      ["suroit", "pecheur", "Octave part à la pêche, sous la pluie.", "Ce chapeau jaune s'appelle un suroît : la pluie et les vagues glissent dessus.", "", "rare"],
      ["casque-argent", "volcanologue", "Octave s'approche de la lave brûlante.", "Le casque argenté renvoie la chaleur, comme un miroir.", "", "rare"],
      ["chapeau-brousse", "archeologue", "Octave cherche un trésor très ancien, dans le sable.", "Ce grand chapeau protège du soleil, toute la journée.", "", "rare"],
      ["casquette-train", "conducteur", "Tchou, tchou ! Octave fait avancer le train.", "Avec cette casquette, tout le monde sait qu'il conduit le train.", "Il faut qu'on sache tout de suite qui il est.", ""],
    ]);
  });
  test("ce qui se défendrait n'est jamais proposé comme faux : les paires relevées à la relecture", () => {
    for (const p of ["pompier pilote", "pompier ambulancier", "pompier policier", "chercheur astronaute", "chercheur volcanologue", "electricien mecanicien", "macon architecte", "macon peintre", "jardinier fleuriste", "maitre bibliothecaire", "docteur dentiste"]) { const [a, b] = p.split(" "); expect([p, proches(a, b)]).toEqual([p, true]); }
    // « que lui faut-il pour… ? » : le premier sert à cela, le second ferait aussi l'affaire
    const AUSSI = "lance arrosoir, lance tuyaux, lance robinet, extincteur arrosoir, extincteur tuyaux, extincteur robinet, arrosoir tuyaux, arrosoir lance, ampoule baton, stethoscope casque_audio, eprouvette fouet, eprouvette louche, eprouvette marmite, rateau pelle_pain, pince pelle_pain, fourche pelle_pain, betonniere pelle_pain, fauteuil brancard, brancard fauteuil, sacoche caisse_chat, sacoche brouette, pelle_pain pince, vase bidon_lait, vase marmite, graines lance, sachet graines, dentier brosse, rouleau rouleau_peinture";
    for (const p of AUSSI.split(", ")) { const [a, b] = p.split(" "); expect([p, memeUsage(a, b), memeUsage(b, a)]).toEqual([p, true, true]); }
    expect([vehiculesProches("fusee", "avion"), vehiculesProches("avion", "fusee"), vehiculesProches("fusee", "train")]).toEqual([true, true, false]);
    // l'image qui manque : celles d'une autre histoire qui iraient aussi
    for (const p of ["ecrire_lettre histoire", "ecrire_lettre illustrer", "histoire plan", "🐄 🐑", "🌳 semer", "champ_ble carottes_terre"]) { const [a, b] = p.split(" "); expect([p, seRessemblent(a, b), seRessemblent(b, a)]).toEqual([p, true, true]); }
  });
  test("deux métiers proches, dans un sens comme dans l'autre ; l'usage d'un outil aussi", () => {
    for (const a of METIERS) for (const b of METIERS) expect([a.id, b.id, proches(a.id, b.id)]).toEqual([a.id, b.id, proches(b.id, a.id)]);
    expect([proches("docteur", "ambulancier"), proches("docteur", "veterinaire"), proches("boulanger", "cuisinier"), memeUsage("lance", "extincteur"), memeUsage("lance", "ciseaux")]).toEqual([true, false, true, true, false]);
    // un métier ne se sert pas d'un outil qu'il ne pourrait pas défendre
    expect([seSert("coiffeur", "ciseaux"), seSert("couturier", "ciseaux"), seSert("macon", "ciseaux"), seSert("jardinier", "echelle"), seSert("facteur", "echelle")]).toEqual([true, true, false, true, false]);
  });
  test("les chapeaux d'Octave : une image seule, une image avec lui, et deux chapeaux qui se défendraient ne sont jamais ensemble", () => {
    expect(CHAPEAUX.length).toBe(12); expect(!!ELEMENTS["metiers/octave-nu"]).toBe(true);
    for (const c of CHAPEAUX) { expect([c.id, !!ELEMENTS[`metiers/chapeau-${c.id}`], !!ELEMENTS[`metiers/octave-${c.id}`], !!METIER[c.metier]]).toEqual([c.id, true, true, true]); for (const x of c.pas) expect([c.id, x, !!CHAPEAU[x]]).toEqual([c.id, x, true]); }
  });
  test("des chapeaux qui se ressemblent, ou qui iraient aussi : jamais proposés ensemble", () => {
    const PAIRES = ["casque-pompier casque-argent", "casque-pompier casque-chantier", "casque-chantier casque-argent", "casque-chantier suroit", "casque-chantier chapeau-brousse", "casquette-police casquette-pilote", "casquette-police casquette-train", "casquette-pilote casquette-train", "casquette-pilote casque-astronaute", "chapeau-paille chapeau-brousse", "chapeau-paille suroit", "chapeau-paille voile", "chapeau-brousse suroit", "chapeau-brousse voile", "voile casque-astronaute"];
    const ensemble = (a: string, b: string) => !CHAPEAU[a].pas.includes(b) && !CHAPEAU[b].pas.includes(a);
    for (const p of PAIRES) { const [a, b] = p.split(" "); expect([p, ensemble(a, b)]).toEqual([p, false]); }
    // et il en reste assez pour en proposer quatre
    for (const c of CHAPEAUX) expect([c.id, CHAPEAUX.filter((x) => x !== c && ensemble(c.id, x.id)).length >= 3]).toEqual([c.id, true]);
  });
  test("treize histoires de quatre images, qui restent justes avec trois", () => {
    expect(SUITES.length).toBe(13);
    for (const s of SUITES) {
      expect([s.id, s.etapes.length, new Set(s.etapes.map((e) => e.art)).size, s.enlever >= 1 && s.enlever <= 2]).toEqual([s.id, 4, 4, true]);
      for (const e of s.etapes) { expect([s.id, e.art, aImage(e.art)]).toEqual([s.id, e.art, true]); expect(e.dit).toMatch(/^[A-ZÀÉ].*\.$/); }
      expect(s.question).toMatch(/ \?$/); expect(s.fin).toMatch(/ !$/);
    }
    expect(SUITE.pain.etapes.map((e) => e.art)).toEqual(["champ_ble", "moulin", "pate", "pain_four"]); expect(SUITE.pull.etapes.map((e) => e.art)).toEqual(["🐑", "tonte", "🧶", "dechets/pull"]);
  });
  test("les secours : 15, 17, 18 et 112 ; pour un malade, « les pompiers » n'est jamais compté comme une erreur", () => {
    expect(Object.fromEntries(Object.entries(SERVICES).map(([k, s]) => [k, s.numero]))).toEqual({ pompiers: "18", samu: "15", police: "17", europe: "112" });
    for (const s of Object.values(SERVICES)) expect(s.numeroDit).toContain(s.numero);
    expect(SITUATIONS.length).toBe(16);
    for (const s of SITUATIONS) { expect([s.id, aImage(s.art)]).toEqual([s.id, true]); if (s.service === "samu") expect([s.id, s.aussi]).toEqual([s.id, ["pompiers"]]); }
    for (const x of ["pompiers", "samu", "police"] as Service[]) expect([x, SITUATIONS.filter((s) => s.service === x).length >= 4]).toEqual([x, true]);
    // qui appeler, écrit ici une deuxième fois
    const QUI: Record<string, string> = { pompiers: "feu_maison feu_foret feu_voiture feu_poubelle feu_cuisine", samu: "tombee poitrine naissance produit_bu velo_tombe", police: "vitre_cassee porte_forcee sac_vole voiture_volee", europe: "camping vacances" };
    expect(Object.fromEntries(Object.keys(QUI).map((k) => [k, SITUATIONS.filter((s) => s.service === k).map((s) => s.id).join(" ")]))).toEqual(QUI);
    expect(SITUATIONS.filter((s) => s.service === "europe").every((s) => /en vacances en (Espagne|Italie)/.test(s.dit))).toBe(true);
  });
  test("les bons réflexes : un seul bon geste, et une raison pour chaque autre", () => {
    expect(REFLEXES.length).toBe(14);
    // le bon geste, écrit ici une deuxième fois
    expect(Object.fromEntries(REFLEXES.map((r) => [r.id, r.bon.nom]))).toEqual({ feu: "Je préviens un adulte", fumee: "À quatre pattes", ascenseur: "Par l'escalier", dire: "Mon nom, et où je suis", raccrocher: "J'écoute encore", bobo: "D'un pansement", jouer: "Le téléphone en jouet", perdu: "Je demande à la vendeuse", medicament: "Je le montre à un adulte", brulure: "Je la mets sous l'eau fraîche", sirene: "Elle se met sur le côté", alarme: "Je sors avec la classe", adresse: "Mon adresse", allumettes: "Je la donne à un adulte" });
    for (const r of REFLEXES) { expect([r.id, r.bon.non]).toEqual([r.id, undefined]); expect([r.id, r.faux.length >= 1 && r.faux.every((f) => !!f.non)]).toEqual([r.id, true]); for (const c of [r.bon, ...r.faux]) expect([r.id, c.art, aImage(c.art)]).toEqual([r.id, c.art, true]); expect(new Set([r.bon, ...r.faux].map((c) => c.art)).size).toBe(1 + r.faux.length); }
  });
});

// ---------- L'activité ----------
let dom: { unregister: () => Promise<void> | void } | null = null;
try {
  const { GlobalRegistrator } = await import("@happy-dom/global-registrator");
  if (!GlobalRegistrator.isRegistered) GlobalRegistrator.register({ url: "https://archipel.local/", width: 1194, height: 834 });
  dom = GlobalRegistrator;
} catch { /* pas de DOM simulé */ }
afterAll(() => dom?.unregister());
const withDom = test.skipIf(!dom);

const { SKILLS } = await import("../src/core");
const { freshItem, identityOf, memoireExercices, spokenOptions } = await import("../src/host");
const { sentences } = await import("../src/voix");
const { sfx } = await import("../src/services");
const A = await import("../src/activities/metiers");
const V = await import("../src/activities/metiers_scene");
const { metiers, PHRASES_METIERS: ph, voiceLines, S } = A;
type Item = import("../src/activities/metiers").MetierItem;
type Kind = import("../src/activities/metiers").Kind;
type Ctx = import("../src/host").Ctx;

const force = (n: number, theta = 1) => Object.fromEntries(metiers.skills.map((s) => [s, { n, theta, streak: 1, forms: [], nextReview: 0, firstSeen: 1, lastSeen: 1 }]));
const profil = (n = 30, plus: object = {}) => ({ name: "Lou", vus: {}, skills: n ? force(n) : {}, knownK: 0, stairs: {}, ...plus }) as never;
const ctx = (graine: number, p: never = profil()): Ctx => ({ profile: p, rng: makeRng(graine), known: new Set<string>(), now: 1798100000000 }) as never;
const NIVEAUX = [1, 2, 3, 4, 5, 6], tirages = new Map<string, Item[]>();
/** 900 exercices d'un niveau ; n : combien l'enfant en a déjà réussi dans chaque compétence. */
const items = (niveau: number, n = 30): Item[] => { const k = `${niveau}:${n}`; if (!tirages.has(k)) tirages.set(k, Array.from({ length: 900 }, (_, i) => metiers.generate(niveau, ctx(i + 1, profil(n))))); return tirages.get(k)!; };
const PHRASES = new Set(voiceLines().flatMap((x) => sentences(x.text)));
const muettes = (t: string) => sentences(t).filter((s) => !PHRASES.has(s));
const impose = (v: object, niveau = 3, graine = 1, c: Ctx = ctx(graine)): Item => { (globalThis as any).__archipelTest = { metiers: [v] }; try { return metiers.generate(niveau, c); } finally { delete (globalThis as any).__archipelTest; } };
const SORTES: Record<number, Kind[]> = { 1: ["qui", "besoin"], 2: ["outil", "prendre", "rendre"], 3: ["lieu", "vehicule", "ramener"], 4: ["intrus", "chapeau"], 5: ["ordre", "manque"], 6: ["secours", "reflexe"] };
const TOUTES: Kind[] = Object.values(SORTES).flat();
const niveauDe = (k: Kind) => Number(Object.entries(SORTES).find(([, l]) => l.includes(k))![0]);

describe("les niveaux", () => {
  const COMPETENCE: Record<Kind, string> = { qui: S.qui, besoin: S.qui, outil: S.outils, prendre: S.outils, rendre: S.outils, intrus: S.outils, chapeau: S.outils, lieu: S.lieux, vehicule: S.lieux, ramener: S.lieux, ordre: S.etapes, manque: S.etapes, secours: S.secours, reflexe: S.secours };
  test("cinq compétences au référentiel ; chaque sorte à son niveau", () => {
    expect(metiers.skills).toEqual(["DECOUV.METIERS.QUI", "DECOUV.METIERS.OUTILS", "DECOUV.METIERS.LIEUX", "DECOUV.METIERS.ETAPES", "DECOUV.METIERS.SECOURS"]);
    for (const s of metiers.skills) expect(`${s} ${SKILLS.find((x) => x.id === s)?.activity} ${SKILLS.find((x) => x.id === s)?.domain}`).toBe(`${s} metiers decouvertes`);
    for (const n of NIVEAUX) { expect([n, [...new Set(items(n).map((it) => it.kind))].sort()]).toEqual([n, [...SORTES[n]].sort()]); for (const it of items(n)) expect([it.kind, it.skill, it.level]).toEqual([it.kind, COMPETENCE[it.kind], n]); }
  });
  test("des plus connus au moins connus : douze métiers pour commencer, puis les autres quand l'enfant réussit", () => {
    const rangs = (n: number, niveau = 1) => new Set(items(niveau, n).flatMap((it) => (it.kind === "qui" || it.kind === "besoin" ? it.choix.map((p) => metierDe(p).rang) : [])));
    expect([...rangs(0)]).toEqual([1]); expect([...rangs(8)].sort()).toEqual([1, 2]); expect([...rangs(30)].sort()).toEqual([1, 2, 3]);
    // beaucoup d'essais ratés n'ouvrent pas la suite
    const rate = Array.from({ length: 300 }, (_, i) => metiers.generate(1, ctx(i + 1, { ...(profil(0) as any), skills: force(30, -1) } as never)));
    expect([...new Set(rate.flatMap((it) => it.choix.map((p) => metierDe(p).rang)))]).toEqual([1]);
    // quand un rang vient de s'ouvrir, ses métiers reviennent plus souvent que les autres
    const neufs = items(1, 8).filter((it) => metierDe(it.cible).rang === 2).length / items(1, 8).length; expect(neufs).toBeGreaterThan(0.55); expect(neufs).toBeLessThan(0.9);
    expect(new Set(items(1, 0).map((it) => it.choix.length))).toEqual(new Set([3])); expect(new Set(items(1, 30).map((it) => it.choix.length))).toEqual(new Set([4]));
  });
  test("« Premiers pas » : le premier niveau, les métiers les plus connus, deux choix, puis trois", () => {
    const p = (n: number) => profil(n, { parcours: "premiers" }), l = (n: number) => Array.from({ length: 200 }, (_, i) => metiers.generate(1, ctx(i + 1, p(n))));
    expect(new Set(l(0).map((it) => it.choix.length))).toEqual(new Set([2])); expect(new Set(l(30).map((it) => it.choix.length))).toEqual(new Set([3])); expect(new Set(l(30).flatMap((it) => it.choix.map((x) => metierDe(x).rang)))).toEqual(new Set([1]));
  });
  test("autant de femmes que d'hommes, à un près, à chaque question ; et chaque métier dans les deux", () => {
    const vus = new Map<string, Set<string>>(); let f = 0, tout = 0;
    for (const n of NIVEAUX) for (const it of items(n)) {
      const gens = [...it.choix, ...(it.paires ?? []).map((x) => x.place)].filter((x) => /-[fh]$/.test(x) && metierDe(x)), unique = [...new Set(gens)];
      for (const p of [...unique, ...(it.montre && /-[fh]$/.test(it.montre) ? [it.montre] : [])]) { f += genreDe(p) === "f" ? 1 : 0; tout++; vus.set(metierDe(p).id, (vus.get(metierDe(p).id) ?? new Set()).add(genreDe(p))); }
      if (unique.length < 2) continue;
      const femmes = unique.filter((p) => genreDe(p) === "f").length; expect([it.kind, Math.abs(unique.length - 2 * femmes) <= 1]).toEqual([it.kind, true]);
    }
    expect(Math.abs(f / tout - 0.5)).toBeLessThan(0.03); for (const m of METIERS) expect([m.id, vus.get(m.id)?.size]).toEqual([m.id, 2]);
  });
  test("une seule réponse se défend", () => {
    for (const n of NIVEAUX) for (const e of [0, 8, 30]) for (const it of items(n, e)) {
      const autres = it.choix.filter((c) => c !== it.cible); expect([it.kind, new Set(it.choix).size]).toEqual([it.kind, it.choix.length]);
      switch (it.kind) {
        case "qui": case "besoin": expect(it.choix).toContain(it.cible); for (const c of autres) expect([it.cible, c, proches(metierDe(it.cible).id, metierDe(c).id)]).toEqual([it.cible, c, false]); break;
        case "outil": expect([it.montre, !!OUTIL[it.montre!].pasQui]).toEqual([it.montre, false]); for (const c of autres) expect([it.montre, c, seSert(metierDe(c).id, it.montre!)]).toEqual([it.montre, c, false]); expect(seSert(metierDe(it.cible).id, it.montre!)).toBe(true); break;
        case "prendre": expect(OUTIL[it.cible].pasPour).toBeFalsy(); for (const c of autres) expect([it.montre, it.cible, c, seSert(metierDe(it.montre!).id, c) || memeUsage(it.cible, c)]).toEqual([it.montre, it.cible, c, false]); break;
        case "rendre": for (const a of it.paires!) for (const b of it.paires!) expect([a.piece, b.place, seSert(metierDe(b.place).id, a.piece)]).toEqual([a.piece, b.place, a === b]); break;
        case "lieu": for (const c of autres) expect([it.cible, c, LIEU[it.cible].pas.includes(c)]).toEqual([it.cible, c, false]); expect(metierDe(it.montre!).lieu).toBe(it.cible); break;
        case "vehicule": if (it.montre! in VEHICULE) { expect(metierDe(it.cible).vehicule).toBe(it.montre!); for (const c of autres) expect(vehiculesProches(metierDe(c).vehicule!, it.montre!)).toBe(false); } else { expect(metierDe(it.montre!).vehicule).toBe(it.cible); for (const c of autres) expect(vehiculesProches(c, it.cible)).toBe(false); } break;
        case "ramener": for (const a of it.paires!) for (const b of it.paires!) if (a !== b) expect([a.piece, b.place, metierDe(a.piece).lieu === b.place || LIEU[metierDe(a.piece).lieu!].pas.includes(b.place)]).toEqual([a.piece, b.place, false]); break;
        case "intrus": expect([it.choix.length, seSert(metierDe(it.montre!).id, it.cible)]).toEqual([4, false]); for (const c of autres) expect([it.montre, c, METIER[metierDe(it.montre!).id].outils.includes(c), memeUsage(c, it.cible)]).toEqual([it.montre, c, true, false]); break;
        case "chapeau": for (const c of autres) expect([it.cible, c, CHAPEAU[it.cible].pas.includes(c) || CHAPEAU[c].pas.includes(it.cible)]).toEqual([it.cible, c, false]); break;
        case "ordre": expect(it.choix.length).toBe(e >= 4 ? 4 : 3); expect([...it.choix].sort()).toEqual([...it.images!].sort()); expect(it.choix).not.toEqual(it.images!); expect(SUITE[it.cible].etapes.map((x) => x.art).filter((a) => it.images!.includes(a))).toEqual(it.images!); break;
        case "manque": expect(it.images![it.trou!]).toBe(it.cible); expect(autres.length).toBe(2); for (const c of autres) { expect([it.cible, c, seRessemblent(it.cible, c)]).toEqual([it.cible, c, false]); expect(it.images).not.toContain(c); expect(SUITES.filter((s) => s.etapes.some((x) => x.art === c)).every((s) => s.genre !== SUITE[it.montre!].genre)).toBe(true); } break;
        case "secours": { const x = SITUATION[it.montre!]; expect(it.cible).toBe(x.service); for (const s of it.services!) if (s !== x.service) expect([x.id, s, !!x.aussi?.includes(s)]).toEqual([x.id, s, false]); break; }
        default: expect(it.choix).toContain(REFLEXE[it.montre!].bon.art);
      }
    }
  });
  test("chaque sorte a au moins une douzaine d'exercices différents, dès le début (huit chapeaux : les plus connus) ; le même ne revient pas avant trois parties", () => {
    for (const k of TOUTES) {
      for (const n of [k === "reflexe" ? 1 : 0, 30]) { const vus = new Set(items(niveauDe(k), n).filter((it) => it.kind === k).map((it) => identityOf(metiers, it))); expect([k, n, vus.size >= (k === "chapeau" && !n ? 8 : 12), vus.size]).toEqual([k, n, true, vus.size]); }
      const p = profil(0) as any, derniere = new Map<string, number>(), ecarts: number[] = [];
      for (let j = 0; j < 60; j++) {
        const seen: Record<string, number> = {}, debut = Date.now(), retenir = memoireExercices(p, "metiers", seen), c = ctx(j * 7919 + 3, p);
        for (let i = 0; i < metiers.items; i++) { const it = freshItem(metiers, niveauDe(k), c, seen, 80, debut) as Item, cle = identityOf(metiers, it); if (it.kind !== k) continue; if (derniere.has(cle) && j >= 10) ecarts.push(j - derniere.get(cle)!); derniere.set(cle, j); }
        retenir(); for (const e of Object.keys(p.vus.metiers)) p.vus.metiers[e] = Math.min(p.vus.metiers[e], debut) - 86400000;
      }
      const moyenne = ecarts.reduce((a, b) => a + b, 0) / Math.max(1, ecarts.length); expect([k, ecarts.length === 0 || moyenne >= 3, moyenne]).toEqual([k, true, moyenne]);
    }
  });
});

describe("le hasard est juste", () => {
  test("la bonne réponse n'a pas de place à elle", () => {
    for (const k of TOUTES.filter((k) => !["rendre", "ramener", "ordre"].includes(k))) {
      const l = items(niveauDe(k), 30).filter((it) => it.kind === k && it.choix.length), n = Math.max(...l.map((it) => it.choix.length));
      const place = (it: Item) => (k === "secours" ? it.services!.indexOf(it.cible as Service) : it.choix.indexOf(it.cible)), larges = l.filter((it) => it.choix.length === n);
      for (let i = 0; i < n; i++) { const part = larges.filter((it) => place(it) === i).length / larges.length; expect([k, n, i, part > 0.5 / n && part < 1.7 / n]).toEqual([k, n, i, true]); }
    }
  });
  test("on commence au niveau 1 ; trois réponses, puis quatre quand l'enfant est à l'aise ; le troisième rang attend seize exercices réussis", () => {
    expect(metiers.startLevel({} as never)).toBe(1); expect([metiers.maxLevel, metiers.items]).toEqual([6, 5]);
    for (const k of ["qui", "besoin", "outil", "prendre", "lieu", "vehicule", "chapeau"] as Kind[]) for (const [n, choix] of [[0, 3], [30, 4]] as const) expect([k, n, [...new Set(items(niveauDe(k), n).filter((it) => it.kind === k).map((it) => it.choix.length))]]).toEqual([k, n, [choix]]);
    const rang = (n: number, theta = 1) => A.rangDe({ profile: { skills: force(n, theta) } } as never, S.qui); expect([0, 6, 7, 15, 16, 40].map((n) => rang(n))).toEqual([1, 1, 2, 2, 3, 3]); expect(rang(40, -0.1)).toBe(1);
    expect(A.rangDe({ profile: { parcours: "premiers", skills: force(40) } } as never, S.qui)).toBe(1);
  });
  test("les chapeaux les moins connus attendent que l'enfant soit à l'aise", () => {
    const vus = (n: number) => [...new Set(items(4, n).filter((it) => it.kind === "chapeau").flatMap((it) => it.choix))].sort(); const rares = CHAPEAUX.filter((c) => c.rare).map((c) => c.id);
    expect(rares).toEqual(["voile", "suroit", "casque-argent", "chapeau-brousse"]); expect(vus(0).length).toBe(8); expect(vus(0).some((c) => rares.includes(c))).toBe(false); expect(vus(30).length).toBe(12);
  });
  test("au niveau 6, le tout premier exercice est un appel : le téléphone d'Octave vient d'être montré", () => {
    for (let g = 1; g <= 80; g++) expect(metiers.generate(6, ctx(g, profil(0))).kind).toBe("secours");
    expect(new Set(items(6, 1).map((it) => it.kind))).toEqual(new Set(["secours", "reflexe"]));
  });
});

describe("ce qui se dit est vrai", () => {
  test("la question dit de qui, de quoi on parle, avec le bon genre", () => {
    expect(impose({ kind: "qui", metier: "pompier" }, 1).prompt).toBe("Qui éteint les incendies et aide les gens en danger ?");
    for (const n of NIVEAUX) for (const it of items(n)) {
      const f = !!it.montre && /-[fh]$/.test(it.montre) && genreDe(it.montre) === "f";
      if (it.kind === "prendre") expect(it.prompt).toBe(`Voici ${nomDe(it.montre!)}. Que lui faut-il pour ${OUTIL[it.cible].pour} ?`);
      if (it.kind === "lieu") expect(it.prompt).toBe(`Voici ${nomDe(it.montre!)}. Où travaille-t-${f ? "elle" : "il"} ?`);
      if (it.kind === "intrus") expect(it.prompt).toBe(`Voici ${nomDe(it.montre!)}. Un objet n'est pas à ${f ? "elle" : "lui"}. Lequel ?`);
      if (it.kind === "outil") expect(it.prompt).toBe(`Voici ${OUTIL[it.montre!].nom}. Qui s'en sert pour travailler ?`);
      const oui: Record<Kind, () => string> = { qui: () => phraseDe(it.cible), besoin: () => phraseDe(it.cible), outil: () => sertA(it.montre!), prendre: () => sertA(it.cible), rendre: () => "Chacun a retrouvé ses affaires.", lieu: () => LIEU[it.cible].dit, vehicule: () => VEHICULE[it.montre! in VEHICULE ? it.montre! : it.cible].dit, ramener: () => "Tout le monde est au travail.", intrus: () => `${sertA(it.cible)} Ce n'est pas à ${f ? "elle" : "lui"}.`, chapeau: () => CHAPEAU[it.cible].why, ordre: () => SUITE[it.cible].fin, manque: () => `${ditImage(it.cible, it.montre)} ${SUITE[it.montre!].fin}`, secours: () => `${SERVICES[it.cible as Service].numeroDit}${it.rappel ? " En vrai, on appelle seulement si c'est grave." : ""}`, reflexe: () => REFLEXE[it.montre!].oui };
      expect([it.kind, metiers.success!(it)]).toEqual([it.kind, `Oui ! ${oui[it.kind]()}`]);
    }
    expect(metiers.success!(impose({ kind: "secours", situation: "feu_maison" }, 6, 1, ctx(1, profil(0))))).toBe("Oui ! Le numéro des pompiers, c'est le 18. En vrai, on appelle seulement si c'est grave.");
    expect(metiers.success!(impose({ kind: "manque", suite: "pain", trou: 1 }, 5))).toBe("Oui ! Au moulin, on écrase le blé : ça fait de la farine. Et voilà du bon pain !");
  });
  test("chacun a une idée à lui, qui ne dit ni son nom, ni son lieu", () => {
    expect(new Set(METIERS.map((m) => m.indice)).size).toBe(33);
    for (const m of METIERS) expect([m.id, m.indice, A.trahit(m.indice, m.h), A.trahit(m.indice, m.f), m.lieu ? A.trahit(m.indice, LIEU[m.lieu].nom) : false]).toEqual([m.id, m.indice, false, false, false]);
    expect([A.trahit("À la clinique vétérinaire, on soigne les animaux.", "le vétérinaire"), A.trahit("Le cuisinier prépare les repas du restaurant.", "le restaurant"), A.trahit("La truelle sert à étaler le ciment.", "la rue"), A.trahit("Le docteur soigne les gens malades.", "le cabinet médical")]).toEqual([true, true, false, false]);
  });
  test("toutes les phrases sont propres, et enregistrées", () => {
    for (const { text } of voiceLines()) { expect(text).not.toMatch(/undefined|null|NaN|\s{2}| ,|\bde le\b|\bde les\b|\bà le\b|\bà les\b|\ble (a|e|é|i|o|u|h)[^n]*ambul/); expect([text, /[.!?…]$/.test(text)]).toEqual([text, true]); }
    for (const n of NIVEAUX) for (const e of [0, 30]) for (const it of items(n, e)) { expect([it.prompt, muettes(it.prompt)]).toEqual([it.prompt, []]); const oui = metiers.success!(it); expect([oui, muettes(oui)]).toEqual([oui, []]); }
    expect(muettes(metiers.pitch)).toEqual([]);
  });
});

// ---------- L'écran ----------
interface Vue { stage: HTMLElement; view: any; dits: string[]; reponses: { ok: boolean; dit?: string }[]; etapes: string[] }
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
function monter(it: Item, graine = 7): Vue {
  document.body.innerHTML = ""; const stage = document.createElement("div"); stage.className = "stage"; document.body.appendChild(stage);
  const v: Vue = { stage, dits: [], reponses: [], etapes: [], view: null };
  let n = 0;
  v.view = { stage, rng: makeRng(graine), answer: (ok: boolean, _el: unknown, dit?: string) => { v.reponses.push({ ok, dit }); }, say: async (t: string) => { v.dits.push(t); }, reecouter: (t: string) => { v.dits.push(t); }, hintStep: () => n, etape: (q: string) => { v.etapes.push(q); }, finJouee: () => {} };
  (sfx as any).tap = () => {}; (sfx as any).drum = () => {}; (sfx as any).success = () => {}; (sfx as any).soft = () => {};
  metiers.render(it, v.view); return v;
}
const toucher = (el: Element | null | undefined) => { expect(el).toBeTruthy(); (el as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true })); };
const cartesDe = (v: Vue) => Array.from(v.stage.querySelectorAll<HTMLElement>("[data-t]"));
const actives = (v: Vue) => cartesDe(v).filter((c) => c.style.pointerEvents !== "none" && !c.classList.contains("ct-partie"));
const brille = (v: Vue) => Array.from(v.stage.querySelectorAll<HTMLElement>(".glow"));

describe("ce que voit l'enfant", () => {
  const A_CARTES: Kind[] = ["qui", "besoin", "outil", "prendre", "lieu", "vehicule", "intrus", "chapeau", "reflexe"];
  withDom("les questions à cartes : une carte par réponse, son nom dessous, lu après la question ; la bonne réussit, une autre dit ce qui est vrai d'elle", () => {
    for (const k of A_CARTES) for (let g = 1; g <= 40; g++) {
      const it = impose({ kind: k }, niveauDe(k), g), v = monter(it), l = cartesDe(v);
      expect([k, l.map((c) => c.dataset.t)]).toEqual([k, it.choix]); expect(spokenOptions(v.stage).length).toBe(it.choix.length); for (const o of spokenOptions(v.stage)) expect([k, o.text, muettes(o.text)]).toEqual([k, o.text, []]);
      expect(l.every((c) => !!c.querySelector("img") && !!c.getAttribute("aria-label"))).toBe(true);
      // ce qui est vrai de la carte touchée, et d'elle seule
      const vrai = (id: string) => (/-[fh]$/.test(id) && metierDe(id) ? phraseDe(id) : k === "lieu" ? LIEU[id].dit : k === "vehicule" ? VEHICULE[id].dit : k === "chapeau" ? CHAPEAU[id].why : k === "reflexe" ? REFLEXE[it.montre!].faux.find((f) => f.art === id)!.non! : `${sertA(id)}${k === "intrus" ? ` C'est bien à ${genreDe(it.montre!) === "f" ? "elle" : "lui"}.` : ""}`);
      for (const c of l) if (c.dataset.t !== it.cible) { toucher(c); const r = v.reponses.at(-1)!; expect([k, r.ok, muettes(r.dit!)]).toEqual([k, false, []]); expect(r.dit).toBe(`${vrai(c.dataset.t!)} Cherche encore.`); }
      toucher(l.find((c) => c.dataset.t === it.cible)); expect([k, v.reponses.at(-1)!.ok]).toEqual([k, true]); const n = v.reponses.length; for (const c of l) toucher(c); expect(v.reponses.length).toBe(n);
    }
    const it = impose({ kind: "intrus", metier: "coiffeur", objets: ["ciseaux", "truelle", "peigne", "brosse"], intrus: "truelle" }, 4), v = monter(it); toucher(v.stage.querySelector('[data-t="ciseaux"]'));
    expect(v.reponses[0].dit).toMatch(/^Les ciseaux servent à couper bien droit\. C'est bien à (elle|lui)\. Cherche encore\.$/); expect(metiers.success!(it)).toMatch(/^Oui ! La truelle sert à étaler le ciment\. Ce n'est pas à (elle|lui)\.$/);
  });
  withDom("les aides : une idée, puis une image de moins, puis la bonne ; toujours une phrase enregistrée", () => {
    for (const k of A_CARTES) for (let g = 1; g <= 25; g++) {
      const it = impose({ kind: k }, niveauDe(k), g), v = monter(it), n = it.choix.length, dites = [1, 2, 3, 4].map((e) => { const t = metiers.hint(it, e, v.view) as string; return { t, reste: actives(v).length, b: brille(v).map((x) => x.dataset.t) }; });
      for (const d of dites) expect([k, d.t, muettes(d.t), d.t.length > 0]).toEqual([k, d.t, [], true]);
      expect([k, dites[0].reste, dites[0].b]).toEqual([k, n, []]);
      // chaque aide apporte autre chose que la précédente
      expect([k, dites.map((d) => d.t), new Set(dites.map((d) => d.t)).size]).toEqual([k, dites.map((d) => d.t), 4]);
      // la bonne réponse n'est jamais écartée ; à la quatrième aide, elle seule brille
      expect(actives(v).some((c) => c.dataset.t === it.cible)).toBe(true); expect([k, dites[3].b]).toEqual([k, [it.cible]]); if (n >= 3) expect([k, dites[1].reste]).toEqual([k, n - 1]);
    }
  });
  withDom("la première aide donne une idée, jamais la réponse ; la quatrième dit ce qui est vrai de la bonne", () => {
    const reponse = (it: Item) => (["qui", "besoin", "outil"].includes(it.kind) || it.montre! in VEHICULE ? nomDe(it.cible) : it.kind === "lieu" ? LIEU[it.cible].nom : it.kind === "vehicule" ? VEHICULE[it.cible].nom : it.kind === "chapeau" ? CHAPEAU[it.cible].nom : OUTIL[it.cible].nom);
    for (const k of ["qui", "besoin", "outil", "prendre", "lieu", "vehicule", "intrus", "chapeau"] as Kind[]) for (const it of items(niveauDe(k), 30).filter((x) => x.kind === k).slice(0, 220)) {
      const idee = metiers.hint(it, 1, monter(it).view) as string;
      // (« Regarde cet avion » : quand la question a déjà le mot, l'aide peut le redire. La manette et le vase : dire à quoi ils servent, c'est
      // l'idée même de la question ; l'enfant fait encore le chemin des fleurs au fleuriste, du train au conducteur)
      if (k !== "intrus" && !A.trahit(it.prompt, reponse(it)) && !["manette", "vase"].includes(it.montre!)) expect([k, idee, reponse(it), A.trahit(idee, reponse(it))]).toEqual([k, idee, reponse(it), false]);
      if (k === "intrus") expect(idee).toBe(phraseDe(it.montre!));
      if (k === "chapeau") expect(idee).toBe(CHAPEAU[it.cible].aide ?? ph.proteger);
    }
    for (const c of CHAPEAUX) expect([c.id, A.trahit(c.dit, c.nom)]).toEqual([c.id, false]);
  });
  withDom("« une image de moins » : seulement quand il y en a une de moins", () => {
    for (const k of A_CARTES) for (let g = 1; g <= 25; g++) {
      const it = impose({ kind: k }, niveauDe(k), g), v = monter(it); let avant = actives(v).length;
      for (const e of [1, 2, 3, 4]) { const t = metiers.hint(it, e, v.view) as string, reste = actives(v).length; if (t.includes(ph.uneDeMoins)) expect([k, e, reste]).toEqual([k, e, avant - 1]); avant = reste; }
    }
  });
  withDom("deux réponses seulement : après une erreur, l'autre brille dès la deuxième aide", () => {
    const deux: Item[] = [impose({ kind: "reflexe", reflexe: "fumee" }, 6), impose({ kind: "secours", situation: "tombee" }, 6), impose({ kind: "qui", metier: "facteur" }, 1, 3, ctx(3, profil(0, { parcours: "premiers" })))];
    for (const it of deux) {
      const v = monter(it), bon = it.kind === "secours" ? it.cible : it.cible; expect(cartesDe(v).length).toBe(2); metiers.hint(it, 1, v.view); metiers.hint(it, 2, v.view); expect(brille(v)).toEqual([]);
      const w = monter(it); toucher(cartesDe(w).find((c) => c.dataset.t !== bon)); const t = metiers.hint(it, 2, w.view) as string; expect([it.kind, brille(w).map((x) => x.dataset.t), t.endsWith(ph.brille), muettes(t)]).toEqual([it.kind, [bon], true, []]);
    }
  });
  withDom("la même mauvaise carte touchée deux fois d'affilée (un doigt qui rebondit) ne compte qu'une erreur", async () => {
    const it = impose({ kind: "outil", outil: "truelle" }, 2), v = monter(it), [a, b] = cartesDe(v).filter((c) => c.dataset.t !== it.cible);
    toucher(a); toucher(a); expect(v.reponses.length).toBe(1); toucher(b); expect(v.reponses.length).toBe(2); toucher(a); expect(v.reponses.length).toBe(3); await attendre(520); toucher(a); expect(v.reponses.length).toBe(4);
  });
  withDom("chaque carte montre ce qu'elle dit : le bon personnage, le bon outil, le bon lieu, le bon chapeau", () => {
    const src = (c: Element) => decodeURIComponent(c.querySelector("img")!.getAttribute("src")!), fichier = (art: string) => imageImagier(art)?.fichier ?? ELEMENTS[art.includes("/") ? art : `metiers/${art}`].fichier;
    for (const k of A_CARTES) for (let g = 1; g <= 20; g++) {
      const it = impose({ kind: k }, niveauDe(k), g), v = monter(it);
      for (const c of cartesDe(v)) {
        const id = c.dataset.t!, gens = /-[fh]$/.test(id) && metierDe(id), art = gens ? id : ["prendre", "intrus"].includes(k) ? OUTIL[id].art : k === "lieu" ? LIEU[id].art : k === "vehicule" ? VEHICULE[id].art : k === "chapeau" ? `chapeau-${id}` : id;
        expect([k, id, src(c).endsWith(fichier(art))]).toEqual([k, id, true]);
        const nom = gens ? nomDe(id) : ["prendre", "intrus"].includes(k) ? OUTIL[id].nom : k === "lieu" ? LIEU[id].nom : k === "vehicule" ? VEHICULE[id].nom : k === "chapeau" ? CHAPEAU[id].nom : [REFLEXE[it.montre!].bon, ...REFLEXE[it.montre!].faux].find((x) => x.art === id)!.nom;
        expect([k, c.getAttribute("aria-label"), c.querySelector(".lab")!.textContent]).toEqual([k, nom.replace(/^./, (x) => x.toUpperCase()), nom.replace(/^./, (x) => x.toUpperCase())]);
      }
    }
    // les réflexes qui parlent d'une chose la montrent, à côté des réponses
    const vus = REFLEXES.filter((x) => x.montre).map((x) => { const v = monter(impose({ kind: "reflexe", reflexe: x.id }, 6)), m = v.stage.querySelector(".me-modele")!; expect([x.id, m.getAttribute("aria-label"), src(m).endsWith(fichier(x.montre!.art))]).toEqual([x.id, x.montre!.nom, true]); return x.id; }); expect(vus).toEqual(["medicament", "sirene", "alarme", "allumettes"]);
  });
  withDom("après une erreur, l'aide commence par elle", () => {
    const it = impose({ kind: "lieu", metier: "coiffeur" }, 3), v = monter(it); let aide = ""; v.view.answer = (ok: boolean) => { if (!ok) aide = metiers.hint(it, 2, v.view) as string; };
    const faux = cartesDe(v).filter((c) => c.dataset.t !== it.cible).at(-1)!; toucher(faux); expect(aide.startsWith(LIEU[faux.dataset.t!].dit)).toBe(true);
    // ce qui est vrai de l'erreur ne se dit qu'une fois, et c'est cette image-là qui s'en va
    expect(aide.split(LIEU[faux.dataset.t!].dit).length).toBe(2); expect(faux.style.pointerEvents).toBe("none"); expect(actives(v).length).toBe(it.choix.length - 1);
    // la première aide, venue après une erreur : ce qui est vrai de cette erreur, puis l'idée
    const idee = metiers.hint(it, 1, monter(it).view) as string, w = monter(it); let premiere = ""; w.view.answer = (ok: boolean) => { if (!ok) premiere = metiers.hint(it, 1, w.view) as string; };
    const f = cartesDe(w).find((c) => c.dataset.t !== it.cible)!; toucher(f); expect([premiere.startsWith(LIEU[f.dataset.t!].dit), premiere.endsWith(idee), muettes(premiere)]).toEqual([true, true, []]);
  });
  withDom("rendre, emmener : une pièce à la mauvaise place dit ce qui est vrai ; chacune à la sienne, et c'est gagné", async () => {
    for (const k of ["rendre", "ramener"] as Kind[]) for (let g = 1; g <= 12; g++) {
      const it = impose({ kind: k }, niveauDe(k), g), v = monter(it), piece = (id: string) => v.stage.querySelector(`[data-piece="${id}"]`), place = (id: string) => v.stage.querySelector(`[data-place="${id}"]`), [a, b, c] = it.paires!;
      toucher(piece(a.piece)); expect(v.dits.at(-1)).toBe(`${k === "rendre" ? OUTIL[a.piece].nom.replace(/^./, (x) => x.toUpperCase()) : nomDe(a.piece).replace(/^./, (x) => x.toUpperCase())}.`); expect(muettes(v.dits.at(-1)!)).toEqual([]);
      toucher(place(b.place)); expect([k, v.reponses.at(-1)]).toEqual([k, { ok: false, dit: `${k === "rendre" ? sertA(a.piece) : LIEU[b.place].dit} Cherche encore.` }]);
      for (const x of [a, b, c]) { toucher(piece(x.piece)); toucher(place(x.place)); await attendre(5); }
      await attendre(30); expect([k, v.reponses.at(-1)!.ok, v.etapes.length]).toEqual([k, true, 2]);
    }
  });
  withDom("rendre, emmener : on entend le nom de chaque place, de chaque pièce ; la pièce reste dans la main ; l'hôte sait quand la fin est jouée", async () => {
    for (const k of ["rendre", "ramener"] as Kind[]) {
      const it = impose({ kind: k }, niveauDe(k), 4), v = monter(it), x = it.paires![0], place = v.stage.querySelector<HTMLElement>(`[data-place="${x.place}"]`)!, fins: unknown[] = []; v.view.finJouee = (p: unknown) => fins.push(p);
      // l'hôte les lit après la question, avec un haut-parleur sur chacune
      expect(spokenOptions(v.stage).map((o) => o.el.dataset.place)).toEqual(Array.from(v.stage.querySelectorAll<HTMLElement>("[data-place]")).map((p) => p.dataset.place)); for (const o of spokenOptions(v.stage)) expect([o.text, muettes(o.text)]).toEqual([o.text, []]);
      toucher(place); expect([v.dits.at(-1), v.reponses.length]).toEqual([`${place.getAttribute("aria-label")}.`, 0]); expect(muettes(v.dits.at(-1)!)).toEqual([]); toucher(place);
      for (const y of it.paires!) { toucher(v.stage.querySelector(`[data-piece="${y.piece}"]`)); toucher(v.stage.querySelector(`[data-place="${y.place}"]`)); await attendre(5); }
      await attendre(30); expect([k, v.reponses.at(-1)!.ok, fins.length]).toEqual([k, true, 1]);
      for (const y of it.paires!) expect([k, v.stage.querySelector(`[data-place="${y.place}"] .me-recu img`)?.getAttribute("src")]).toEqual([k, v.stage.querySelector(`[data-piece="${y.piece}"] img`)!.getAttribute("src")]);
    }
  });
  withDom("rendre, emmener, ranger : la deuxième aide montre la pièce, la troisième sa place", () => {
    for (const k of ["rendre", "ramener"] as Kind[]) for (let g = 1; g <= 8; g++) {
      const it = impose({ kind: k }, niveauDe(k), g), v = monter(it), x = it.paires!.find((p) => p.piece === it.choix[0])!, l = () => brille(v).map((e) => e.dataset.piece ?? e.dataset.place).sort();
      metiers.hint(it, 1, v.view); expect(l()).toEqual([]); metiers.hint(it, 2, v.view); expect(l()).toEqual([x.piece]); metiers.hint(it, 3, v.view); expect(l()).toEqual([x.piece, x.place].sort());
    }
    const it = impose({ kind: "ordre", suite: "pull", n: 4 }, 5), v = monter(it); metiers.hint(it, 1, v.view); expect(brille(v)).toEqual([]);
    metiers.hint(it, 2, v.view); expect(brille(v).map((e) => e.dataset.place)).toEqual(["0"]); metiers.hint(it, 3, v.view); expect(brille(v).map((e) => e.dataset.place ?? e.dataset.t).sort()).toEqual(["0", "🐑"].sort());
  });
  withDom("rendre, emmener : l'aide parle de la pièce que l'enfant vient de prendre, puis la pose", async () => {
    for (const k of ["rendre", "ramener"] as Kind[]) {
      const it = impose({ kind: k }, niveauDe(k), 5), v = monter(it), x = it.paires![2]; toucher(v.stage.querySelector(`[data-piece="${x.piece}"]`));
      const l = [1, 2, 3, 4].map((e) => metiers.hint(it, e, v.view) as string); for (const t of l) expect([t, muettes(t)]).toEqual([t, []]);
      expect(l[1]).toBe(k === "rendre" ? sertA(x.piece) : phraseDe(x.piece)); await attendre(20); expect(v.stage.querySelector(`[data-place="${x.place}"]`)!.classList.contains("ct-pleine")).toBe(true);
    }
  });
  withDom("dans l'ordre : l'image touchée va à la première place ; une image trop tôt dit qu'il manque quelque chose avant", async () => {
    for (const n of [3, 4]) for (const s of SUITES) {
      const it = impose({ kind: "ordre", suite: s.id, n }, 5), v = monter(it), p = (a: string) => v.stage.querySelector(`[data-t="${a}"]`); expect([s.id, it.images!.length, cartesDe(v).length]).toEqual([s.id, n, n]);
      toucher(p(it.images![1])); expect(v.reponses.at(-1)).toEqual({ ok: false, dit: `${ditImage(it.images![1], s.id)} ${ph.avant}` }); expect(muettes(v.reponses.at(-1)!.dit!)).toEqual([]);
      const l = [1, 2, 3].map((e) => metiers.hint(it, e, v.view) as string); expect(l[0]).toBe(ph.premier); expect(l[1]).toBe(`${ditImage(it.images![0], s.id)} ${ph.ici}`); for (const t of l) expect([t, muettes(t)]).toEqual([t, []]);
      for (const a of it.images!) { toucher(p(a)); await attendre(4); } await attendre(20);
      expect([s.id, v.reponses.at(-1)!.ok]).toEqual([s.id, true]); for (const t of v.dits) expect([t, muettes(t)]).toEqual([t, []]);
    }
  });
  // le doigt : prendre la pièce, la poser sur la place (les cadres sont posés à la main : ici, rien n'a de taille)
  const glisser = (v: Vue, piece: string, place: string) => {
    const cadrer = (l: HTMLElement[], y: number) => l.forEach((x, i) => { (x as any).getBoundingClientRect = () => ({ left: 200 * i, top: y, right: 200 * i + 100, bottom: y + 100, width: 100, height: 100, x: 200 * i, y }); });
    cadrer(Array.from(v.stage.querySelectorAll<HTMLElement>("[data-place]")), 0); cadrer(Array.from(v.stage.querySelectorAll<HTMLElement>(".ct-piece")), 400);
    const p = v.stage.querySelector<HTMLElement>(piece)!, a = p.getBoundingClientRect(), b = v.stage.querySelector<HTMLElement>(place)!.getBoundingClientRect(), ev = (type: string, x: number, y: number) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX: x, clientY: y });
    p.dispatchEvent(ev("pointerdown", a.left + 50, a.top + 50)); window.dispatchEvent(ev("pointermove", a.left + 60, a.top + 30)); window.dispatchEvent(ev("pointermove", b.left + 50, b.top + 50)); window.dispatchEvent(ev("pointerup", b.left + 50, b.top + 50));
  };
  withDom("au doigt : une image glissée directement à sa vraie place est juste, même si une autre manque avant ; à une autre place, non", async () => {
    const it = impose({ kind: "ordre", suite: "pain", n: 4 }, 5), v = monter(it), fins: unknown[] = []; v.view.finJouee = (p: unknown) => fins.push(p);
    glisser(v, '[data-t="pate"]', '[data-place="2"]'); await attendre(20); expect([v.reponses.length, v.stage.querySelector('[data-place="2"]')!.classList.contains("ct-pleine")]).toEqual([0, true]);
    glisser(v, '[data-t="moulin"]', '[data-place="3"]'); await attendre(20); expect(v.reponses).toEqual([{ ok: false, dit: "Au moulin, on écrase le blé : ça fait de la farine. Cherche encore." }]);
    for (const [a, k] of [["moulin", 1], ["pain_four", 3], ["champ_ble", 0]] as const) { glisser(v, `[data-t="${a}"]`, `[data-place="${k}"]`); await attendre(20); } await attendre(700);
    expect([v.reponses.at(-1), fins.length]).toEqual([{ ok: true, dit: undefined }, 1]); expect(Array.from(v.stage.querySelectorAll(".me-case")).map((c) => c.getAttribute("aria-label"))).toEqual(SUITE.pain.etapes.map((e, i) => `Image ${i + 1} : ${e.dit}`));
  });
  withDom("au doigt : une pièce qu'on glisse dit son nom", async () => {
    const it = impose({ kind: "rendre", trois: [{ metier: "boulanger", outil: "four" }, { metier: "facteur", outil: "colis" }, { metier: "coiffeur", outil: "peigne" }] }, 2), v = monter(it), x = it.paires!.find((p) => p.piece === "peigne")!;
    glisser(v, '[data-piece="peigne"]', `[data-place="${x.place}"]`); await attendre(20); expect(v.dits[0]).toBe("Le peigne."); expect(v.stage.querySelector(`[data-place="${x.place}"]`)!.classList.contains("ct-pleine")).toBe(true);
  });
  withDom("la réussite attend que tout soit arrivé dans les mains, même quand le dernier objet arrive avant les autres", async () => {
    const it = impose({ kind: "rendre", trois: [{ metier: "boulanger", outil: "four" }, { metier: "facteur", outil: "colis" }, { metier: "coiffeur", outil: "peigne" }] }, 2), v = monter(it), [a, b, c] = it.paires!;
    v.stage.querySelectorAll<HTMLElement>(".me-recu").forEach((x, i) => { (x as any).getBoundingClientRect = () => ({ left: 200 * i + 60, top: 60, right: 200 * i + 90, bottom: 90, width: 30, height: 30, x: 200 * i + 60, y: 60 }); });
    for (const x of [a, b]) glisser(v, `[data-piece="${x.piece}"]`, `[data-place="${x.place}"]`);
    const p = v.stage.querySelector<HTMLElement>(`[data-piece="${c.piece}"]`)!; (p as any).getBoundingClientRect = () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }); toucher(p); toucher(v.stage.querySelector(`[data-place="${c.place}"]`));
    const arrives = () => v.stage.querySelectorAll(".me-recu img").length; await attendre(60); expect([arrives(), v.reponses.length]).toEqual([1, 0]); await attendre(750); expect([arrives(), v.reponses.at(-1)?.ok]).toEqual([3, true]);
  });
  withDom("une histoire : chaque image a sa phrase à entendre ; chaque place vide a un nom ; l'oreille redit de quoi on parle", async () => {
    const it = impose({ kind: "ordre", suite: "miel", n: 4 }, 5), v = monter(it); expect(spokenOptions(v.stage).map((o) => o.text)).toEqual(it.choix.map((a) => ditImage(a, "miel"))); for (const o of spokenOptions(v.stage)) expect(muettes(o.text)).toEqual([]);
    expect(Array.from(v.stage.querySelectorAll(".me-case")).map((c) => c.getAttribute("aria-label"))).toEqual(["Image 1, vide", "Image 2, vide", "Image 3, vide", "Image 4, vide"]);
    toucher(v.stage.querySelector('[data-t="abeille_fleur"]')); await attendre(10); expect(v.etapes).toEqual(["D'où vient le miel ? Et après ?"]); expect(muettes(v.etapes[0])).toEqual([]);
    const m = impose({ kind: "manque", suite: "miel", trou: 1 }, 5), w = monter(m); expect(spokenOptions(w.stage).map((o) => o.text)).toEqual(m.choix.map((a) => ditImage(a, m.images!.includes(a) ? "miel" : undefined)));
  });
  withDom("l'aide pose la première image attendue, et ne raconte pas deux fois", async () => {
    const it = impose({ kind: "ordre", suite: "pain", n: 4 }, 5), v = monter(it); toucher(v.stage.querySelector('[data-place="2"]')); expect(v.reponses.length).toBe(0);
    expect(metiers.hint(it, 4, v.view)).toBe("Le blé pousse dans le champ. Et après ?"); await attendre(20); expect(v.stage.querySelector('[data-place="0"]')!.classList.contains("ct-pleine")).toBe(true);
    // l'aide a déjà raconté l'image : elle ne la redit pas en la posant ; l'enfant, lui, l'entend quand il pose la suivante
    expect(v.dits).toEqual([]); toucher(v.stage.querySelector('[data-t="moulin"]')); await attendre(20); expect(v.dits).toEqual(["Au moulin, on écrase le blé : ça fait de la farine. Et après ?"]);
  });
  withDom("l'image qui manque : trois images proposées ; une autre histoire se dit", async () => {
    for (const s of SUITES) for (let trou = 0; trou < 4; trou++) {
      const it = impose({ kind: "manque", suite: s.id, trou }, 5, trou + 1), v = monter(it), p = (a: string) => v.stage.querySelector(`[data-t="${a}"]`); expect(v.stage.querySelectorAll(".me-donnee").length).toBe(3); expect(cartesDe(v).length).toBe(3);
      const l = [1, 2, 3, 4].map((e) => metiers.hint(it, e, v.view) as string); for (const t of l) expect([t, muettes(t)]).toEqual([t, []]);
      const w = monter(it), faux = it.choix.find((c) => c !== it.cible)!; toucher(w.stage.querySelector(`[data-t="${faux}"]`)); expect(w.reponses[0].dit).toBe(`${ditImage(faux)} ${ph.autre}`); expect(muettes(w.reponses[0].dit!)).toEqual([]);
      toucher(w.stage.querySelector(`[data-t="${it.cible}"]`)); await attendre(10); expect(w.reponses.at(-1)!.ok).toBe(true); void p;
      // toucher une image déjà posée la raconte
      toucher(w.stage.querySelector(".me-donnee")); expect(muettes(w.dits.at(-1)!)).toEqual([]);
    }
  });
  withDom("le chapeau : il se pose sur la tête d'Octave ; un seul Octave à l'écran", async () => {
    const it = impose({ kind: "chapeau", chapeau: "toque" }, 4), v = monter(it); expect(v.stage.querySelectorAll("[data-sans-hote]").length).toBe(1); expect(v.stage.querySelector(".me-octave img")!.getAttribute("src")).toContain("octave-nu");
    const fins: unknown[] = []; v.view.finJouee = (p: unknown) => fins.push(p); toucher(v.stage.querySelector('[data-t="toque"]')); await attendre(20); expect(fins.length).toBe(1); expect(v.stage.querySelector(".me-octave img")!.getAttribute("src")).toContain("octave-toque"); expect(v.stage.querySelector(".me-octave")!.getAttribute("aria-label")).toBe("Octave, avec la toque");
  });
  withDom("« Réduire les animations » : l'histoire finie ne saute pas, et n'attend pas", async () => {
    const avant = (globalThis as any).matchMedia, E = Element.prototype as any, anim = E.animate; let sauts = 0; E.animate = () => { sauts++; return { finished: Promise.resolve() }; };
    try {
      const l = [document.createElement("div"), document.createElement("div")]; (globalThis as any).matchMedia = (q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} });
      const t0 = performance.now(); await V.vagueImages(l); expect([sauts, performance.now() - t0 < 60]).toEqual([0, true]);
      (globalThis as any).matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }); await V.vagueImages(l); expect(sauts).toBe(2);
    } finally { (globalThis as any).matchMedia = avant; E.animate = anim; }
  });
  test("ce que l'enfant touche a au moins 78 pixels, même sur un petit iPad ; les chiffres en pâle se lisent", () => {
    const css = V.METIERS_SCENE_CSS, regle = (s: string) => css.split("\n").filter((l) => l.startsWith(`${s}{`)).join(" "), mini = (s: string, p: string) => Number(new RegExp(`[{;]${p}:max\\((\\d+)px`).exec(regle(s))?.[1] ?? 0);
    for (const s of [".me-touche", ".me-piece", ".me-vignette", ".me-case", ".me-frise.n4 .me-case", ".me-jouet", ".me-ramener .me-piece"]) expect([s, mini(s, "width") >= 78, mini(s, "height") >= 78]).toEqual([s, true, true]);
    for (const s of [".me-carte", ".me-place", ".me-gens .me-carte", ".me-lieux .me-carte", ".me-gestes .me-carte", ".me-chapeaux .me-carte"]) expect([s, mini(s, "width") >= 78]).toEqual([s, true]);
    const lum = (c: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const pale = /color:(#[0-9A-F]{6})\}$/i.exec(regle(".me-chiffre"))![1], fond = /background:(#[0-9A-F]{6})/i.exec(regle(".me-ecran"))![1]; expect((lum(fond) + 0.05) / (lum(pale) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
  test("la petite fête ne recouvre pas ce qui se découvre", () => { for (const k of TOUTES) expect([k, metiers.feteDiscrete!(impose({ kind: k }, niveauDe(k)))]).toEqual([k, ["rendre", "ramener", "ordre", "manque", "chapeau"].includes(k)]); });
});

describe("les secours", () => {
  withDom("qui appeler, puis son numéro ; un chiffre faux ne s'écrit pas", async () => {
    for (const s of SITUATIONS.filter((x) => x.service !== "europe")) for (const n of [0, 30]) {
      const it = impose({ kind: "secours", situation: s.id }, 6, 3, ctx(3, profil(n))), v = monter(it), num = SERVICES[s.service].numero;
      const faux = cartesDe(v).find((c) => c.dataset.t !== s.service)!; toucher(faux); expect(v.reponses[0]).toEqual({ ok: false, dit: `${SERVICES[faux.dataset.t as Service].dit} Cherche encore.` });
      for (const e of [1, 2, 3, 4]) { const t = metiers.hint(it, e, v.view) as string; expect([t, muettes(t)]).toEqual([t, []]); }
      toucher(v.stage.querySelector(`[data-t="${s.service}"]`)); await attendre(680); expect(v.etapes.length).toBe(1); expect(muettes(v.etapes[0])).toEqual([]); expect(v.dits.at(-1)).toBe(v.etapes[0]);
      // l'enfant qui débute voit le numéro ; à l'aise, il le cherche
      expect([n, v.etapes[0].includes(num), Array.from(v.stage.querySelectorAll(".me-chiffre")).map((c) => c.textContent).join("")]).toEqual([n, n === 0, n === 0 ? num : ""]);
      const t = (c: string) => v.stage.querySelector(`[data-n="${c}"]`); toucher(t("9")); expect(v.reponses.at(-1)!.ok).toBe(false); expect(v.reponses.at(-1)!.dit).toStartWith("Ça, c'est le 9."); expect(muettes(v.reponses.at(-1)!.dit!)).toEqual([]); expect(v.stage.querySelectorAll(".me-ecrit").length).toBe(0);
      const aides = [1, 2, 3].map((e) => metiers.hint(it, e, v.view) as string); expect(aides[0]).toBe(SERVICES[s.service].numeroDit); expect(aides[1]).toBe({ "15": "Le 15 s'écrit avec un 1, puis un 5.", "17": "Le 17 s'écrit avec un 1, puis un 7.", "18": "Le 18 s'écrit avec un 1, puis un 8." }[num]!); expect(aides[2]).toBe(`Cherche le ${num[0]}.`); expect(brille(v).map((x) => x.dataset.n)).toEqual([num[0]]); for (const a of aides) expect([a, muettes(a)]).toEqual([a, []]);
      for (const c of num) toucher(t(c)); expect(v.reponses.at(-1)!.ok).toBe(true); expect(Array.from(v.stage.querySelectorAll(".me-ecrit")).map((c) => c.textContent).join("")).toBe(num);
      // le numéro est fini : une touche de plus ne dit rien, et n'est pas une erreur
      const n1 = v.reponses.length, d1 = v.dits.length; toucher(t("9")); toucher(t(num[0])); expect([v.reponses.length, v.dits.length]).toEqual([n1, d1]);
    }
  });
  withDom("un doigt qui touche deux fois « les pompiers » n'ouvre qu'un téléphone ; l'écran quitté, plus un mot", async () => {
    const it = impose({ kind: "secours", situation: "feu_maison" }, 6), v = monter(it), carte = v.stage.querySelector('[data-t="pompiers"]'); toucher(carte); toucher(carte); await attendre(700);
    expect([v.stage.querySelectorAll(".me-telephone").length, v.etapes.length, v.dits.length]).toEqual([1, 1, 1]);
    const w = monter(it); toucher(w.stage.querySelector('[data-t="pompiers"]')); const n = w.dits.length; w.stage.replaceChildren(); await attendre(700); expect([w.dits.length, w.stage.querySelectorAll(".me-telephone").length]).toEqual([n, 0]);
  });
  withDom("à l'étranger, en Europe : le 112, tout de suite ; l'aide compose un chiffre", async () => {
    const it = impose({ kind: "secours", situation: "camping" }, 6), v = monter(it); expect(it.prompt).toBe("Tu es en vacances en Espagne. Une tente a pris feu ! Quel numéro marche dans toute l'Europe ?"); expect(v.stage.querySelectorAll(".me-chiffre").length).toBe(3);
    expect(metiers.hint(it, 4, v.view)).toBe("Ça, c'est le 1."); expect(v.stage.querySelectorAll(".me-ecrit").length).toBe(1); toucher(v.stage.querySelector('[data-n="1"]')); toucher(v.stage.querySelector('[data-n="2"]')); expect(v.reponses.at(-1)!.ok).toBe(true);
    expect(v.stage.querySelectorAll(".me-touche").length).toBe(10);
  });
  withDom("l'aide compose le dernier chiffre : la réussite parle, l'aide se tait ; au clavier, le téléphone prend la suite", async () => {
    const it = impose({ kind: "secours", situation: "feu_maison" }, 6), v = monter(it), carte = v.stage.querySelector<HTMLElement>('[data-t="pompiers"]')!; carte.focus(); toucher(carte); await attendre(680);
    expect((document.activeElement as HTMLElement)?.dataset.n).toBe("1"); expect(metiers.hint(it, 4, v.view)).toBe("Ça, c'est le 1."); expect(metiers.hint(it, 4, v.view)).toBe(""); expect(v.reponses.at(-1)!.ok).toBe(true);
    expect(metiers.hint(impose({ kind: "secours", situation: "vacances" }, 6), 2, monter(impose({ kind: "secours", situation: "vacances" }, 6)).view)).toBe("Le 112 s'écrit avec un 1, encore un 1, puis un 2.");
  });
  test("« seulement si c'est grave » : rappelé au début, puis de temps en temps", () => {
    expect(Array.from({ length: 60 }, (_, g) => impose({ kind: "secours" }, 6, g + 1, ctx(g + 1, profil(0))).rappel).every(Boolean)).toBe(true);
    const part = Array.from({ length: 400 }, (_, g) => impose({ kind: "secours" }, 6, g + 1).rappel).filter(Boolean).length / 400; expect(part).toBeGreaterThan(0.2); expect(part).toBeLessThan(0.5);
  });
});

describe("les scènes", () => {
  withDom("le téléphone d'Octave se montre une fois, avant la première question sur les secours", async () => {
    const it = impose({ kind: "secours", situation: "feu_maison" }, 6), dits: string[] = [], dire = async (t: string) => { dits.push(t); };
    expect(metiers.avant!(it, ctx(1), dire)).toBeNull(); expect(metiers.avant!(impose({ kind: "qui" }, 1), ctx(1, profil(0)), dire)).toBeNull();
    const sc = metiers.avant!(it, ctx(1, profil(0)), dire)!; document.body.innerHTML = ""; document.body.append(sc.el); expect(sc.texte).toBe(V.TELEPHONE.texte); expect(sc.indice(1)).toBe(V.TELEPHONE.touche);
    toucher(sc.el.querySelector(".me-jouet")); await sc.fin; expect(dits).toEqual([V.TELEPHONE.vrai, V.TELEPHONE.adulte]);
  });
  withDom("à la fin, Octave essaie jusqu'à trois chapeaux ; la flèche arrête quand on veut", async () => {
    const dits: string[] = [], dire = async (t: string) => { dits.push(t); }, sc = metiers.cloture!(ctx(4), dire)!; document.body.innerHTML = ""; document.body.append(sc.el);
    const b = Array.from(sc.el.querySelectorAll<HTMLElement>("[data-t]")); expect(b.length).toBe(3); expect(sc.el.querySelectorAll("[data-sans-hote]").length).toBe(1); expect(sc.texte).toBe(V.ESSAYAGE.texte);
    for (const x of b) { toucher(x); await attendre(20); expect(sc.el.querySelector(".me-octave img")!.getAttribute("src")).toContain(`octave-${x.dataset.t}`); }
    await sc.fin; expect(dits.at(-1)).toBe(V.ESSAYAGE.fin); for (const t of dits) expect([t, muettes(t)]).toEqual([t, []]);
    const s2 = metiers.cloture!(ctx(5), dire)!; document.body.append(s2.el); toucher(s2.el.querySelector(".me-suite")); await s2.fin;
    // trois chapeaux différents, et tous finissent par passer
    const vus = new Set<string>(); for (let g = 1; g <= 60; g++) { const l = Array.from(metiers.cloture!(ctx(g), dire)!.el.querySelectorAll<HTMLElement>("[data-t]")).map((x) => x.dataset.t!); expect([g, new Set(l).size]).toEqual([g, 3]); for (const x of l) vus.add(x); } expect(vus.size).toBe(12);
  });
  withDom("un seul chapeau ne finit pas la scène ; « Non, je reste » : Octave reprend, et la scène peut finir", async () => {
    const dits: string[] = [], dire = async (t: string) => { dits.push(t); }, sc = metiers.cloture!(ctx(6), dire)!, ecran = document.createElement("div"); ecran.className = "screen"; ecran.append(sc.el); document.body.replaceChildren(ecran); let finie = false; void sc.fin.then(() => { finie = true; });
    const b = Array.from(sc.el.querySelectorAll<HTMLElement>("[data-t]")); sc.reprendre!(); expect(dits).toEqual([]); toucher(b[0]); await attendre(400); expect([finie, dits]).toEqual([false, [CHAPEAU[b[0].dataset.t!].why, V.ESSAYAGE.encore]]);
    sc.reprendre!(); await attendre(20); expect(dits.slice(2)).toEqual([CHAPEAU[b[0].dataset.t!].why, V.ESSAYAGE.encore]);
    // la fenêtre s'ouvre pendant le troisième chapeau : la scène attend ; fermée, elle finit
    toucher(b[1]); await attendre(20); const f = document.createElement("div"); f.className = "overlay"; ecran.append(f); const avant = dits.length; toucher(b[2]); await attendre(400); const coupee = finie;
    f.remove(); sc.reprendre!(); await attendre(500); expect([coupee, finie, dits.length > avant]).toEqual([false, true, true]);
  });
  test("les phrases des scènes sont enregistrées", () => { for (const t of [...Object.values(V.TELEPHONE), ...Object.values(V.ESSAYAGE)]) expect([t, muettes(t)]).toEqual([t, []]); });
});

describe("la gommette, les images, l'astuce", () => {
  test("une gommette par famille d'exercices, avec sa raison dite", () => {
    const refs = new Set<string>();
    for (const k of TOUTES) { const s = metiers.sticker({ items: 5, firstTry: 5, helped: 0, errors: 0, last: impose({ kind: k }, niveauDe(k)), learned: [] }, ctx(1)); refs.add(s.ref!); expect(s.kind).toBe("metier"); expect(muettes(s.reason)).toEqual([]); expect(s.svg).toContain("<image "); }
    expect([...refs].sort()).toEqual(["etapes", "lieux", "outils", "qui", "secours"]); expect(A.metierStickerSVG("inconnue")).toContain("pompier-f");
  });
  test("toutes les images de l'atelier servent", async () => {
    const { readFileSync } = await import("node:fs"), src = ["src/metiers.ts", "src/activities/metiers.ts", "src/activities/metiers_scene.ts"].map((f) => readFileSync(`${import.meta.dir}/../${f}`, "utf8")).join("\n");
    const faits = new Set([...METIERS.flatMap((m) => [`${m.id}-f`, `${m.id}-h`]), ...CHAPEAUX.flatMap((c) => [`chapeau-${c.id}`, `octave-${c.id}`]), "octave-nu"]);
    const inutiles = Object.keys(ELEMENTS).filter((n) => n.startsWith("metiers/")).map((n) => n.slice(8)).filter((n) => !faits.has(n) && !new RegExp(`["\` (/]${n}["\` )]`).test(src)); expect(inutiles).toEqual([]);
  });
  test("l'astuce pour le parent existe pour chaque sorte", () => { for (const k of TOUTES) expect(metiers.tip(impose({ kind: k }, niveauDe(k))).length).toBeGreaterThan(20); });
  test("l'intrus se cache chez tous ceux qui ont trois objets à eux", () => { expect(POUR_INTRUS.length).toBeGreaterThanOrEqual(24); expect(jusqua(1).length).toBe(12); });
});
