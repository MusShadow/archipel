import { describe, expect, test } from "bun:test";
import { makeRng } from "../src/core";
import * as T from "../src/temps";
import * as K from "../src/calendrier";

// Livraison 6, lot 4 : ce que l'appli sait de l'heure (src/temps.ts), des moments, des saisons, des jours, des mois et de la
// date (src/calendrier.ts). Sans rien d'affiché : les deux activités ont leurs propres tests (horloge, calendrier).
const leJour = (y: number, m: number, j: number) => new Date(y, m - 1, j, 12).getTime();

describe("l'heure, en mots", () => {
  test("les nombres de zéro à cinquante-neuf", () => {
    expect([0, 1, 7, 16, 17, 20, 21, 22, 31, 45, 51, 59].map((n) => T.nombreDit(n))).toEqual(["zéro", "un", "sept", "seize", "dix-sept", "vingt", "vingt et un", "vingt-deux", "trente et un", "quarante-cinq", "cinquante et un", "cinquante-neuf"]);
    expect([1, 21].map((n) => T.nombreDit(n, true))).toEqual(["une", "vingt et une"]);
    expect(new Set(Array.from({ length: 60 }, (_, n) => T.nombreDit(n))).size).toBe(60);
  });
  test("sur une horloge à aiguilles : et quart, et demie (midi et demi, sans e), moins le quart de l'heure suivante", () => {
    expect(["03:00", "01:00", "12:00", "03:15", "03:30", "03:45", "12:15", "12:30", "11:45", "12:45", "15:30"].map(T.diteAiguilles)).toEqual([
      "trois heures", "une heure", "midi", "trois heures et quart", "trois heures et demie", "quatre heures moins le quart", "midi et quart", "midi et demi", "midi moins le quart", "une heure moins le quart", "trois heures et demie"]);
    expect(() => T.diteAiguilles("03:20")).toThrow();
  });
  test("en chiffres : le zéro de devant ne se dit pas, vingt et une heures, minuit", () => {
    expect(["08:20", "08:08", "14:35", "21:10", "01:00", "00:00", "12:30", "20:00"].map(T.diteChiffres)).toEqual(["huit heures vingt", "huit heures huit", "quatorze heures trente-cinq", "vingt et une heures dix", "une heure", "minuit", "douze heures trente", "vingt heures"]);
  });
  test("après midi, on continue de compter : quinze heures, c'est trois heures de l'après-midi", () => {
    expect(["08:00", "13:00", "15:00", "17:00", "18:00", "23:00", "12:00", "00:00"].map(T.diteMaison)).toEqual(["huit heures du matin", "une heure de l'après-midi", "trois heures de l'après-midi", "cinq heures de l'après-midi", "six heures du soir", "onze heures du soir", "midi", "minuit"]);
    for (const t of T.APRES_MIDI) expect(T.memeHeure(t, T.ecrite(T.lue(t).h - 12))).toBe(true);
    expect(T.APRES_MIDI.map((t) => t.slice(0, 2))).toEqual(["13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"]);
  });
});

describe("les aiguilles", () => {
  test("leur place : la petite avance aussi entre deux numéros", () => {
    expect(T.angles("03:00")).toEqual({ petite: 90, grande: 0 });
    expect(T.angles("12:00")).toEqual({ petite: 0, grande: 0 });
    expect(T.angles("03:30")).toEqual({ petite: 105, grande: 180 });
    expect(T.angles("15:45")).toEqual({ petite: 112.5, grande: 270 });
  });
  test("aller et retour : des minutes à l'heure, et de l'heure aux minutes", () => {
    for (const t of [...T.PILES, ...T.DEMIES, ...T.QUARTS, ...T.MOINS_QUART]) expect(T.depuisMinutes(T.minutesDe(t))).toBe(t);
    expect([0, -60, 720, 719, 45].map(T.depuisMinutes)).toEqual(["12:00", "11:00", "12:00", "11:59", "12:45"]);
  });
  test("chaque niveau a ses heures, et le pas de ses flèches", () => {
    expect(Object.values(T.HEURES_NIVEAU).map((l) => l.length)).toEqual([12, 12, 12, 12, 24]);
    expect(["03:00", "03:30", "03:15", "03:45"].map(T.pasDe)).toEqual([60, 30, 15, 15]);
  });
});

describe("les aiguilles sous le doigt", () => {
  test("la petite, lâchée : l'heure la plus proche ; à la demie, lâchée sur un numéro, c'est cette heure-là", () => {
    const a = (angle: number, m: number) => T.depuisMinutes(T.petiteLachee(angle, m));
    // sur le trois, à un doigt près : trois heures et demie, jamais deux heures et demie
    for (const e of [-6, -3, 0, 3, 6]) expect(`${e} ${a(90 + e, 30)}`).toBe(`${e} 03:30`);
    expect([a(105, 30), a(112, 30), a(75, 30), a(81, 30), a(83, 30)]).toEqual(["03:30", "03:30", "02:30", "02:30", "03:30"]);
    expect([a(90, 0), a(104, 0), a(106, 0), a(350, 0), a(5, 0), a(-5, 0)]).toEqual(["03:00", "03:00", "04:00", "12:00", "12:00", "12:00"]);
    // et quart : juste après le trois ; moins le quart : juste avant
    expect([a(90, 15), a(97, 15), a(90, 45), a(110, 45), a(0, 30), a(0, 45)]).toEqual(["03:15", "03:15", "02:45", "03:45", "12:30", "11:45"]);
  });
  test("la grande, posée d'un coup ailleurs : les minutes changent, jamais l'heure en cours", () => {
    const a = (t: string, angle: number) => T.depuisMinutes(T.grandePosee(T.minutesDe(t), angle));
    expect([a("03:00", 180), a("03:15", 270), a("03:45", 0), a("03:45", 360), a("12:00", 90), a("12:30", -90)]).toEqual(["03:30", "03:45", "03:00", "03:00", "12:15", "12:45"]);
  });
  test("ce qu'on voit, pour VoiceOver : la place des aiguilles, jamais l'heure", () => {
    expect([T.decrite("03:00"), T.decrite("03:30"), T.decrite("03:15"), T.decrite("03:45"), T.decrite("12:45"), T.decrite("04:00", true), T.decrite("12:20")]).toEqual([
      "la petite aiguille sur le trois, la grande sur le douze", "la petite aiguille entre le trois et le quatre, la grande sur le six", "la petite aiguille juste après le trois, la grande sur le trois",
      "la petite aiguille juste avant le quatre, la grande sur le neuf", "la petite aiguille juste avant le un, la grande sur le neuf", "la petite aiguille sur le quatre", "la petite aiguille juste après le douze, la grande sur le quatre"]);
  });
});

describe("les leurres de l'heure", () => {
  test("à aiguilles : jamais la bonne heure, jamais deux fois la même, toujours une heure qui se dit", () => {
    for (const t of [...T.PILES, ...T.DEMIES, ...T.QUARTS, ...T.MOINS_QUART]) for (let g = 1; g <= 20; g++) {
      const l = T.leurresAiguilles(t, makeRng(g));
      expect(`${t} ${l.length} ${new Set([t, ...l]).size} ${l.every((x) => T.diteAiguilles(x).length > 3)}`).toBe(`${t} 2 3 true`);
      expect(l.every((x) => /^(0[1-9]|1[0-2]):/.test(x))).toBe(true);
    }
  });
  test("à aiguilles : on y trouve ce qu'on confond vraiment", () => {
    const vus = (t: string) => new Set(Array.from({ length: 60 }, (_, g) => T.leurresAiguilles(t, makeRng(g + 1))).flat());
    // la petite aiguille est entre le trois et le quatre : « quatre heures et demie » est toujours proposé
    for (let g = 1; g <= 20; g++) expect(T.leurresAiguilles("03:30", makeRng(g))).toContain("04:30");
    // le quart d'après et celui d'avant, de la même heure à dire
    for (let g = 1; g <= 20; g++) { expect(T.leurresAiguilles("04:15", makeRng(g))).toContain("03:45"); expect(T.leurresAiguilles("03:45", makeRng(g))).toContain("04:15"); }
    expect([...vus("03:00")].some((x) => x === "04:00") && [...vus("03:00")].some((x) => x === "02:00")).toBe(true);
    expect([...vus("12:30")]).toContain("01:30");
  });
  test("en chiffres : pris dans la liste enregistrée, et proches de la bonne", () => {
    for (const t of T.CHIFFRES) for (let g = 1; g <= 10; g++) {
      const l = T.leurresChiffres(t, makeRng(g));
      expect(`${t} ${l.length} ${new Set([t, ...l]).size} ${l.every((x) => T.CHIFFRES.includes(x))}`).toBe(`${t} 2 3 true`);
    }
    expect(T.leurresChiffres("20:20", makeRng(1)).some((x) => x.startsWith("20:"))).toBe(true);
  });
  test("les heures en chiffres : de la vraie journée, du matin au soir, sans minute en « et un »", () => {
    expect(new Set(T.CHIFFRES).size).toBe(T.CHIFFRES.length);
    for (const t of T.CHIFFRES) { expect(t).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/); expect(`${t} ${/:(01|21|31|41|51)$/.test(t)}`).toBe(`${t} false`); }
    expect(new Set(T.CHIFFRES.map((t) => t.slice(0, 2))).size).toBeGreaterThan(16);
    expect(T.CHIFFRES.filter((t) => T.lue(t).h > 12).length).toBeGreaterThan(20);
  });
});

describe("des heures qui veulent dire quelque chose", () => {
  test("les rendez-vous : l'histoire dit bien l'heure à trouver", () => {
    expect(new Set(T.AGENDA.map((r) => r.heure)).size).toBe(T.AGENDA.length);
    for (const r of T.AGENDA) { expect(r.histoire).toContain(` à ${T.diteAiguilles(r.heure)}`); expect(T.PILES).toContain(r.heure); }
    // sur un réveil, deux heures de l'après-midi s'écrit 14:00 : ces rendez-vous sont tous le matin, ou à midi
    for (const r of T.AGENDA) expect(`${r.histoire} ${T.lue(r.heure).h >= 5 && !/après-midi|soir/.test(r.histoire)}`).toBe(`${r.histoire} true`);
  });
  test("une heure pour chaque moment : une seule réponse se défend", () => {
    const moment: Record<string, string> = { "petit-dejeuner": "matin", dejeuner: "midi", gouter: "apresmidi", diner: "soir", dodo: "nuit", ecole: "matin" };
    for (const q of T.HEURES_DE) {
      expect(T.PILES).toContain(q.heure);
      expect(new Set([q.bonne, ...q.leurres].map((c) => c.id)).size).toBe(3);
      for (const l of q.leurres) expect(`${q.id} ${l.id} ${moment[l.id] !== moment[q.bonne.id]}`).toBe(`${q.id} ${l.id} true`);
    }
    // l'école est aussi l'après-midi : elle n'est jamais proposée à côté du goûter
    for (const q of T.HEURES_DE.filter((x) => x.bonne.id === "gouter")) expect(q.leurres.some((c) => c.id === "ecole")).toBe(false);
  });
});

describe("les moments de la journée", () => {
  test("les cinq moments du programme, dans l'ordre, et une image pour chacun", () => {
    expect(K.MOMENTS.map((m) => m.id)).toEqual(["matin", "midi", "apresmidi", "soir", "nuit"]);
    for (const m of K.MOMENTS) expect(K.ACTIONS.some((a) => a.moment === m.id)).toBe(true);
    expect(K.ACTION["petit-dejeuner"].suite).toBe("on prend son petit-déjeuner.");
  });
  test("les suites à ranger suivent l'ordre de la journée, chez tout le monde", () => {
    const rang = (id: string) => K.ACTIONS.findIndex((a) => a.id === id);
    for (const [nom, s] of Object.entries({ ...K.SUITES, ...K.SUITES_PREMIERS })) {
      for (let i = 1; i < s.length; i++) expect(`${nom} ${s[i]} ${rang(s[i]) > rang(s[i - 1])}`).toBe(`${nom} ${s[i]} true`);
      expect(new Set(s).size).toBe(s.length);
    }
    expect(Object.values(K.SUITES).every((s) => s.length === 4)).toBe(true);
    expect(Object.values(K.SUITES_PREMIERS).every((s) => s.length === 3)).toBe(true);
    // « Premiers pas » : trois moments différents
    for (const s of Object.values(K.SUITES_PREMIERS)) expect(new Set(s.map((id) => K.ACTION[id].moment)).size).toBe(3);
  });
  test("les quatre repas, dans l'ordre", () => expect(K.IDS_REPAS).toEqual(["petit-dejeuner", "dejeuner", "gouter", "diner"]));
});

describe("les saisons", () => {
  test("chaque signe n'est vrai que de sa saison", () => {
    // relu un par un : la nuit qui tombe tôt et les arbres nus (novembre aussi), les longs jours (juin aussi) n'y sont plus
    const SIGNES: Record<string, string> = {
      "Il fait froid, et parfois il neige.": "hiver", "On fête la nouvelle année.": "hiver", "C'est la saison la plus froide.": "hiver",
      "Les bourgeons s'ouvrent, et les arbres fleurissent.": "printemps", "Les oiseaux font leur nid.": "printemps", "Le froid est fini, et les premières fleurs poussent.": "printemps",
      "C'est la saison la plus chaude.": "ete", "C'est la saison des grandes vacances.": "ete", "Les tournesols sont en fleurs, et le blé est tout doré.": "ete",
      "Les feuilles deviennent jaunes et orange, puis elles tombent.": "automne", "On ramasse des châtaignes dans la forêt.": "automne", "Il fait plus frais, et les arbres changent de couleur.": "automne",
    };
    expect(Object.fromEntries(K.SAISONS.flatMap((s) => s.signes.map((x) => [x, s.id])))).toEqual(SIGNES as never);
  });
  test("dans l'ordre ; aucun signe ne dit la saison", () => {
    expect(K.IDS_SAISONS).toEqual(["hiver", "printemps", "ete", "automne"]);
    for (const s of K.SAISONS) for (const x of s.signes) expect(`${x} ${/hiver|printemps|été|automne/i.test(x)}`).toBe(`${x} false`);
    expect(new Set(K.SAISONS.flatMap((s) => s.signes)).size).toBe(12);
  });
  test("les questions : la saison est dite, une réponse, une explication pour chaque leurre", () => {
    for (const q of K.QUESTIONS_SAISONS) {
      expect(q.question.startsWith(`C'est ${K.SAISON[q.saison].nom}`)).toBe(true);
      expect(new Set([q.bonne.id, ...q.leurres.map(([c]) => c.id)]).size).toBe(3);
      for (const [, non] of q.leurres) expect(non.length).toBeGreaterThan(20);
    }
    // les deux questions d'habits sont celles des saisons qu'on apprend en premier
    expect(K.QUESTIONS_SAISONS.filter((q) => q.id.endsWith("habits")).map((q) => q.saison)).toEqual(["hiver", "ete"]);
  });
  test("la saison du jour, en France ; rien les jours où elle change", () => {
    const de = (m: number, j: number) => K.saisonDu(leJour(2026, m, j));
    expect([de(1, 15), de(3, 18), de(3, 22), de(6, 19), de(6, 22), de(9, 21), de(9, 24), de(12, 20), de(12, 23), de(12, 31)]).toEqual(["hiver", "hiver", "printemps", "printemps", "ete", "ete", "automne", "automne", "hiver", "hiver"]);
    // les dates de l'IMCCE, à l'heure de Paris, de 2026 à 2028 : la règle ne se prononce pas ces jours-là
    for (const [y, m, j] of [[2026, 3, 20], [2026, 6, 21], [2026, 9, 23], [2026, 12, 21], [2027, 3, 20], [2027, 6, 21], [2027, 9, 23], [2027, 12, 22], [2028, 3, 20], [2028, 6, 20], [2028, 9, 22], [2028, 12, 21]]) expect(`${y}-${m}-${j} ${K.saisonDu(leJour(y, m, j))}`).toBe(`${y}-${m}-${j} null`);
  });  test("le grand arbre commence par la saison du jour ; quand elle change, par celle qui arrive", () => {
    const le = (m: number, j: number) => K.saisonPourLarbre(new Date(2027, m - 1, j, 15).getTime());
    expect([le(1, 10), le(3, 20), le(5, 1), le(6, 20), le(6, 21), le(8, 1), le(9, 22), le(9, 23), le(11, 1), le(12, 21), le(12, 22), le(12, 25)]).toEqual(["hiver", "printemps", "printemps", "ete", "ete", "ete", "automne", "automne", "automne", "hiver", "hiver", "hiver"]);
    for (let j = 0; j < 366; j++) expect(K.IDS_SAISONS).toContain(K.saisonPourLarbre(new Date(2028, 0, 1 + j, 23, 30).getTime()));
  });

});

describe("les jours, les mois, la date", () => {
  test("sept jours, lundi en premier ; samedi et dimanche ne portent pas, en français, le nom d'un astre", () => {
    expect(K.IDS_JOURS).toEqual(["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]);
    expect(K.JOURS.map((j) => j.astre)).toEqual(["lune", "mars", "mercure", "jupiter", "venus", "saturne", "soleil"]);
    for (const j of K.JOURS) expect(`${j.id} ${/il y a très longtemps/.test(j.pourquoi)}`).toBe(`${j.id} ${j.id === "samedi" || j.id === "dimanche"}`);
    expect(Object.keys(K.JOURS_ASTRES)).toEqual(K.IDS_JOURS.slice(0, 5));
  });
  test("la semaine et l'année tournent en rond", () => {
    expect([K.voisin(K.IDS_JOURS, "dimanche", 1), K.voisin(K.IDS_JOURS, "lundi", -1), K.voisin(K.IDS_MOIS, "décembre", 1), K.voisin(K.IDS_SAISONS, "hiver", -1)]).toEqual(["lundi", "dimanche", "janvier", "automne"]);
  });
  test("douze mois ; la saison n'est dite que pour les mois qui y sont tout entiers", () => {
    expect(K.IDS_MOIS.length).toBe(12);
    expect(K.MOIS.filter((m) => !m.saison).map((m) => m.id)).toEqual(["mars", "juin", "septembre", "décembre"]);
    for (const [i, m] of K.MOIS.entries()) if (m.saison) for (const j of [1, 15, 28]) expect(`${m.id} ${j} ${K.saisonDu(leJour(2027, i + 1, j))}`).toBe(`${m.id} ${j} ${m.saison}`);
    // aucune fête ne dit le nom de son mois
    for (const m of K.MOIS) expect(`${m.fete} ${new RegExp(m.id, "i").test(m.fete)}`).toBe(`${m.fete} false`);
    expect(["avril", "août", "octobre", "mars"].map(K.deMois)).toEqual(["d'avril", "d'août", "d'octobre", "de mars"]);
  });
  test("la page du mois : son premier jour, son nombre de jours, aujourd'hui", () => {
    const p = K.pageDe(leJour(2026, 12, 23));
    expect(p).toEqual({ annee: 2026, mois: 11, premier: 1, jours: 31, aujourdhui: 23 }); // le 1er décembre 2026 est un mardi
    expect([K.jourDu(p, 1), K.jourDu(p, 23), K.jourDu(p, 27), K.premierDu(p, "lundi"), K.premierDu(p, "mardi"), K.premierDu(p, "samedi")]).toEqual(["mardi", "mercredi", "dimanche", 7, 1, 5]);
    expect(K.pageDe(leJour(2028, 2, 29))).toMatchObject({ jours: 29, premier: 1 }); // une année bissextile
    expect(K.pageDe(leJour(2027, 2, 1))).toMatchObject({ jours: 28, premier: 0 });
    for (let m = 1; m <= 12; m++) for (let j = 1; j <= 28; j += 9) { const t = leJour(2027, m, j), q = K.pageDe(t); expect(K.jourDu(q, j)).toBe(["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][new Date(t).getDay()]); }
    expect([1, 2, 21, 31].map(K.quantieme)).toEqual(["le premier", "le deux", "le vingt et un", "le trente et un"]);
  });
  test("les leurres d'un jour, d'un mois : ses voisins d'abord", () => {
    for (let g = 1; g <= 30; g++) {
      const l = K.proches(K.IDS_JOURS, "mercredi", makeRng(g), 2);
      expect(l.sort()).toEqual(["jeudi", "mardi"]);
      expect(K.proches(K.IDS_MOIS, "janvier", makeRng(g), 2).sort()).toEqual(["décembre", "février"].sort());
      expect(K.proches(K.IDS_MOIS, "mai", makeRng(g), 2, ["avril", "juin"])).not.toContain("avril");
    }
  });
});
