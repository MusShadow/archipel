// Livraison 5 (validation finale) : une sauvegarde abîmée ne fait jamais planter la restauration ; la date de la
// dernière séance sert à mettre en garde avant de remplacer des progrès plus récents.
import { describe, expect, test } from "bun:test";

const { normalize, derniereActivite, defaultData } = await import("../src/services");

describe("une sauvegarde abîmée mais lisible", () => {
  test("un profil qui n'est pas un objet est ignoré, sans erreur", () => {
    const d = normalize({ version: 1, profiles: [null, 3, "Lou", [], { id: "p1", name: "Lou", ageMonths: 54 }] });
    expect(d.profiles.map((p) => p.name)).toEqual(["Lou"]);
  });

  test("les valeurs de la mauvaise forme reprennent leur valeur par défaut", () => {
    const d = normalize({
      version: 1,
      profiles: [{ id: "p1", name: "  ", ageMonths: "quatre", knownK: null, createdAt: "hier", skills: [], stairs: "lis", flags: 7 }],
      settings: { rate: "vite", voix: "robot", sessionMinutes: "longtemps", accompanied: "oui", voiceURI: 12 },
    });
    const p = d.profiles[0];
    expect(p.name).toBe("Enfant");
    expect(p.ageMonths).toBe(54);
    expect(p.knownK).toBe(11);
    expect(Number.isFinite(p.createdAt)).toBe(true);
    expect(p.skills).toEqual({});
    expect(p.stairs).toEqual({});
    expect(p.flags).toEqual({});
    const base = defaultData().settings;
    expect(d.settings.rate).toBe(base.rate);
    expect(d.settings.voix).toBe(base.voix);
    expect(d.settings.sessionMinutes).toBe(base.sessionMinutes);
    expect(d.settings.accompanied).toBe(base.accompanied);
    expect(d.settings.voiceURI).toBeNull();
  });

  test("une sauvegarde saine revient à l'identique (âges et nombres écrits en texte compris)", () => {
    const d = normalize({
      version: 1, pin: "1234", activeId: "p1",
      settings: { sessionMinutes: 15, accompanied: false, voiceURI: "fr-voix", rate: 0.8, sessionsPerWeek: 4, voix: "appareil" },
      profiles: [{ id: "p1", name: "Lou", ageMonths: "54", knownK: 25, createdAt: 1000, stairs: { lis: { level: 3, up: 0, down: 0 } } }],
    });
    expect(d.pin).toBe("1234");
    expect(d.activeId).toBe("p1");
    expect(d.settings).toMatchObject({ sessionMinutes: 15, accompanied: false, voiceURI: "fr-voix", rate: 0.8, sessionsPerWeek: 4, voix: "appareil" });
    expect(d.profiles[0]).toMatchObject({ id: "p1", name: "Lou", ageMonths: 54, knownK: 25, createdAt: 1000 });
    expect((d.profiles[0].stairs as Record<string, { level: number }>).lis.level).toBe(3);
  });

  test("dans les listes d'un profil (séances, exercices, gommettes, histoires), ce qui n'est pas un objet est écarté", () => {
    const p = normalize({ profiles: [{ id: "a", name: "Lou", sessions: [null, { start: 1, end: 2 }], log: [7, { t: 3 }], stickers: ["x", { t: 4, kind: "lis" }], stories: [null], goals: ["LECT.MOT.LIRE", 3] }] }).profiles[0];
    expect(p.sessions).toHaveLength(1);
    expect(p.log).toHaveLength(1);
    expect(p.stickers).toHaveLength(1);
    expect(p.stories).toHaveLength(0);
    expect(p.goals).toEqual(["LECT.MOT.LIRE"]);
  });

  test("un débit hors des bornes est ramené entre 0,5 et 1,5", () => {
    expect(normalize({ profiles: [], settings: { rate: 9 } }).settings.rate).toBe(1.5);
    expect(normalize({ profiles: [], settings: { rate: 0 } }).settings.rate).toBe(0.5);
  });
});

describe("la dernière séance d'un jeu de données", () => {
  test("la plus récente des séances et des exercices, tous enfants confondus", () => {
    const d = normalize({ profiles: [
      { id: "a", name: "Lou", sessions: [{ start: 100, end: 200 }, { start: 500, end: 900 }], log: [{ t: 950 }] },
      { id: "b", name: "Élio", sessions: [{ start: 1200, end: 1300 }], log: [] },
    ] });
    expect(derniereActivite(d)).toBe(1300);
  });

  test("aucune séance : rien à comparer", () => {
    expect(derniereActivite(normalize({ profiles: [{ id: "a", name: "Lou" }] }))).toBeNull();
    expect(derniereActivite(normalize({ profiles: [{ id: "a", name: "Lou", sessions: [null, { start: "hier" }], log: [{}] }] }))).toBeNull();
  });
});
