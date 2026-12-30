// Fabriquer la voix de Plume avec Google Cloud, à 0 € (docs/voix-google.md). Le compteur de caractères, l'appel à Google, le moteur et le banc
// d'écoute sont en Python : leurs tests parlent à un faux Google et à un petit « GitHub » sur la machine. Ici, on les lance, et on vérifie ce que
// contient le dépôt, qui est public. L'appli, elle, n'appelle jamais Google.
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
// Un cache vide : ni les journaux ni les sons d'une vraie génération faite sur cette machine ne s'en mêlent.
const cache = mkdtempSync(join(tmpdir(), "voix-google-"));
afterAll(() => rmSync(cache, { recursive: true, force: true }));
const lancer = (...cmd: string[]) => {
  const r = Bun.spawnSync(cmd, { cwd: root, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", VOIX_GOOGLE_ESSAI: "", VOIX_CACHE: cache } });
  return { code: r.exitCode, sortie: r.stdout.toString(), erreurs: r.stderr.toString() };
};
// Suivis par git, ou sur le point de l'être : une clé se voit avant le commit, pas après.
const duDepot = () => lancer("git", "ls-files", "-z", "--cached", "--others", "--exclude-standard").sortie.split("\0").filter((f) => f && existsSync(join(root, f)));

describe("la voix de Google : 0 €, et aucune clé dans le dépôt", () => {
  test("le compteur, l'appel et la sauvegarde tiennent leurs promesses (faux serveur, rien ne sort)", () => {
    const { code, erreurs } = lancer("python3", "scripts/voix/test_google.py");
    expect(code === 0 ? "" : erreurs).toBe("");
    expect(Number(/Ran (\d+) tests/.exec(erreurs)?.[1])).toBeGreaterThanOrEqual(60);
  }, 240_000);

  test("le moteur et le banc d'écoute, de bout en bout (si les outils de la voix sont installés ; la CI ne les a pas)", () => {
    const { code, sortie, erreurs } = lancer("python3", "scripts/voix/test_moteur.py");
    expect(code === 0 ? "" : erreurs.slice(-4000)).toBe("");
    expect(/Ran 16 tests/.test(erreurs) || /Outils de la voix absents/.test(sortie)).toBe(true);
  }, 300_000);

  test("ni clé d'API, ni clé de compte de service, dans aucun fichier du dépôt", () => {
    // Les deux formes de clés d'API de Google (AIza…, et la nouvelle, AQ.…), un jeton, un compte de service.
    const secrets = [/(?<![0-9A-Za-z+/_-])AIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/, /(?<![0-9A-Za-z+/_.-])AQ\.[0-9A-Za-z_-]{30,}/, /ya29\.[0-9A-Za-z_-]{20}/,
      /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/, /"private_key(?:_id)?"\s*:/];
    const textes = duDepot().filter((f) => !/\.(?:mp3|wav|webp|png|jpe?g|ico|woff2?)$/i.test(f));
    expect(textes.length).toBeGreaterThan(200);
    expect(textes.filter((f) => { const t = readFileSync(join(root, f), "utf8"); return secrets.some((s) => s.test(t)); })).toEqual([]);
  }, 60_000);

  test("l'appli n'appelle pas Google : aucune adresse dans son code ni dans la version construite", () => {
    const vus = duDepot().filter((f) => /^(?:src|dist|public)\/.*\.(?:ts|js|html|css|json|webmanifest)$/.test(f));
    expect(vus.length).toBeGreaterThan(100);
    expect(vus.filter((f) => /texttospeech|googleapis\.com/i.test(readFileSync(join(root, f), "utf8")))).toEqual([]);
  }, 60_000);

  test("le pack publié vient d'une vraie voix, jamais d'une répétition", () => {
    const dir = join(root, "public/voix"), index = readdirSync(dir).find((f) => /^index-.*\.json$/.test(f))!;
    expect(JSON.parse(readFileSync(join(dir, index), "utf8")).voix).toMatch(/^(?:Supertonic 3 · F1|Google Cloud · (?:Chirp3-HD-[A-Z][a-z]+|(?:Neural2|Studio|Wavenet|Standard)-[A-Z]))$/);
  });
});
