// Livraison 6, lot 2 : les sons isolés des lettres (« ⟨m⟩ » dans un texte) dans la voix naturelle : la lecture recolle la
// phrase et le son enregistré, la voix de l'appareil a une écriture qu'elle sait dire, et le pack a les 26 sons enseignés
// (le z est enregistré aussi : il attend d'être enseigné).
import { expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { GRAPHEME_ORDER } from "../src/content";
import { finalize, keyOf, parSons, planText, sansSons, son, textKey, tokenize, type VoixIndex } from "../src/voix";

const root = join(import.meta.dir, "..");
const faux = (...cles: string[]) => ({ clips: Object.fromEntries(cles.map((c) => [c, [0, 0, 0, 100]])) }) as unknown as VoixIndex;

test("un son est un mot à part, avec sa ponctuation ; son enregistrement est le même partout", () => {
  expect(tokenize(`C'est : ${son("m")}.`)).toEqual([{ w: "c'est", p: "," }, { w: "⟨m⟩", p: "." }]);
  expect(tokenize(`Oui, ${son("É")}, comme dans étoile !`).map((t) => t.w)).toEqual(["oui", "⟨é⟩", "comme", "dans", "étoile"]);
  for (const t of [`${son("ch")}.`, `${son("ch")},`, `${son("ch")} ?`, son("ch")]) expect(keyOf(finalize(tokenize(t)))).toBe("⟨ch⟩|.");
  expect(textKey(son("ou"))).toBe("⟨ou⟩|.");
});

test("la lecture recolle la phrase et les sons, avec une petite pause", () => {
  const ix = faux("montre-moi|,", "⟨m⟩|.", "⟨o⟩|.", "⟨t⟩|.", "oui|,", "comme dans moto|.", "moto|.");
  const cles = (t: string) => planText(t, ix)?.map((s) => s.key);
  expect(cles(`Montre-moi : ${son("m")}.`)).toEqual(["montre-moi|,", "⟨m⟩|."]);
  expect(cles(`Oui, ${son("m")}, comme dans moto !`)).toEqual(["oui|,", "⟨m⟩|.", "comme dans moto|."]);
  // les sons d'un mot à la suite, sans virgule
  expect(cles(`${son("m")} ${son("o")} ${son("t")} ${son("o")} : moto !`)).toEqual(["⟨m⟩|.", "⟨o⟩|.", "⟨t⟩|.", "⟨o⟩|.", "moto|."]);
  for (const s of planText(`${son("m")} ${son("o")}.`, ix)!.slice(0, -1)) expect(s.gapMs).toBeGreaterThanOrEqual(100);
  // un son sans enregistrement : la phrase entière passe par la voix de l'appareil
  expect(planText(`Montre-moi : ${son("z")}.`, ix)).toBeNull();
});

test("la voix de l'appareil dit une syllabe avec un petit e à la place du son", () => {
  expect(sansSons(`Montre-moi : ${son("ch")}.`)).toBe("Montre-moi : che.");
  expect(sansSons(`${son("m")}, comme dans moto.`)).toBe("me, comme dans moto.");
  for (const g of GRAPHEME_ORDER) expect(sansSons(son(g))).toMatch(/^\p{L}+$/u);
  expect(sansSons("Rien à changer.")).toBe("Rien à changer.");
});

test("à l'enregistrement, une phrase est coupée autour de ses sons", () => {
  expect(parSons(`Oui, ${son("m")}, comme dans moto !`)).toEqual(["Oui,", "⟨m⟩", "comme dans moto !"]);
  expect(parSons(`Ça, c'est : ${son("s")}.`)).toEqual(["Ça, c'est :", "⟨s⟩"]);
  expect(parSons(`${son("m")} ${son("o")} : mo !`)).toEqual(["⟨m⟩", "⟨o⟩", "mo !"]);
  expect(parSons("Écoute bien.")).toEqual(["Écoute bien."]);
});

test("les 27 sons sont dans le dépôt, avec leur source ; les 26 sons enseignés sont dans le pack de voix", () => {
  const src = JSON.parse(readFileSync(join(root, "voix/sons/SOURCES.json"), "utf8"));
  expect(src.licence).toContain("CC BY 4.0");
  for (const g of [...GRAPHEME_ORDER, "z"]) {
    expect({ g, wav: existsSync(join(root, "voix/sons", src.sons[g].fichier)) }).toEqual({ g, wav: true });
    expect(src.sons[g].enregistrement).toMatch(/^siwis_/);
  }
  const dir = join(root, "public/voix");
  const ix: VoixIndex = JSON.parse(readFileSync(join(dir, readdirSync(dir).find((f) => /^index-.*\.json$/.test(f))!), "utf8"));
  for (const g of GRAPHEME_ORDER) {
    const c = ix.clips[`⟨${g}⟩|.`];
    expect({ g, clip: !!c }).toEqual({ g, clip: true });
    expect(c[3]).toBeGreaterThan(120); // assez long pour être entendu
    expect(c[3]).toBeLessThan(900);
  }
});
