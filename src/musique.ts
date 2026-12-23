// Les sons d'instruments dans une phrase (livraison 6, lot 5, l'orchestre de Kiki) : « Écoute. ♪violon♪ Quel instrument
// joue ? ». La voix dit les mots, et l'appli joue le son là où il est écrit, dans l'ordre : l'oreille, la lecture des
// réponses et « Répondre après la question » marchent alors comme pour toutes les phrases. L'enfant ne voit jamais cette
// écriture. Module pur, sans DOM ; la lecture est dans src/services.ts.
const SON = /♪([a-z0-9-]+)♪/g;
export interface Bout { texte?: string; son?: string }
/** Écrit un son dans une phrase. */
export const joue = (id: string): string => `♪${id}♪`;
export const aMusique = (t: string): boolean => t.includes("♪");
/** Les morceaux d'une phrase, dans l'ordre : des mots, des sons (un morceau sans aucune lettre ne se dit pas). */
export function bouts(t: string): Bout[] {
  const out: Bout[] = [];
  let i = 0;
  const texte = (s: string) => { const x = s.trim(); if (/[\p{L}\p{N}]/u.test(x)) out.push({ texte: x }); };
  for (const m of t.matchAll(SON)) { texte(t.slice(i, m.index)); out.push({ son: m[1] }); i = m.index! + m[0].length; }
  texte(t.slice(i));
  return out;
}
/** La phrase sans ses sons (la voix à enregistrer, la voix de l'appareil, le texte affiché). */
export const sansMusique = (t: string): string => bouts(t).map((b) => b.texte).filter(Boolean).join(" ");
/** Combien d'instruments jouent dans la phrase. */
export const nombreDeSons = (t: string): number => (aMusique(t) ? bouts(t).filter((b) => b.son).length : 0);
