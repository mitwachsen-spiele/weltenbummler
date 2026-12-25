// Fußspuren im Sand der Wüstenwelt (#217 Aufgabe 5, Entwurf Teil C: „Spurenfeld: läuft, Spuren bleiben und verwehen
// langsam“) – nur Bild, nie gespeichert, ohne Einfluss auf die Regeln, still: Geht die Figur oder ein Tier von einem
// Sandfeld der Wüste ein Feld weiter, bleibt dort ein Abdruck, der langsam verweht (beim Pustewind schneller). So
// antwortet das Spurenfeld (`SAND.places.spurenfeld`, Wohnort des Fenneks), und überall sonst auf dem Sand bleibt die
// Spur ebenso. Ringpuffer und Formen: mitwachsen-tracks.ts; Läufer, 2D-Zeichnung und was zu sehen ist:
// mitwachsen-footprints.ts (beide generisch, wie die Eis-Welt). Hier: welcher Boden Abdrücke nimmt (Sand der Wüste,
// nicht Weg, Pflaster, Wasser, Sandberge oder feste Dinge), welche Art welchen Abdruck macht und die Farbe. Bei
// reduzierter Bewegung verschwinden die Abdrücke in Stufen. Der 3D-Teil liest `seen` (view-3d.ts). Teil des
// Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Orte)

import { SPECIES, type SpeciesId } from '../../../../data/games/mitwachsen';
import type { SandSpeciesId } from '../../../../data/games/mitwachsen-sand';
import { SAND_COLORS } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { FootPrints } from '../../mitwachsen-footprints';
import { printOf, type PrintKind } from '../../mitwachsen-tracks';
import type { Cell } from '../../mitwachsen-world';

/** Farbe eines Abdrucks als „r,g,b“ (`SAND_COLORS.spur`: warmer Schatten, kein Gold) */
export const SPUR_RGB = [1, 3, 5].map((i) => parseInt(SAND_COLORS.spur.slice(i, i + 2), 16)).join(',');
const ALPHA = 0.55; // ein frischer Abdruck in 2D (etwas deutlicher als im Schnee: der helle Sand schluckt ihn sonst)

/**
 * Nimmt dieses Feld Abdrücke? Sand der Wüste, nicht Weg, Pflaster, Wasser, Sandberge, feste Dinge; seit #217 Review B
 * nicht auf dem weichen Hang der Dünen (`Cell.swell`): Dort läge ein flacher Abdruck halb im Hang
 */
export const soft = (c: Cell) => c.region === 'sand' && c.ground === 'sand' && !c.solid && c.swell === undefined;

/**
 * Abdrücke der acht Arten der Wüste: Kamel und Oryx Hufe (das Kamel wiegt sich zwar beim Gehen, tritt aber breit auf),
 * Fennek und Klippschliefer Tatzen, Springmaus die Hoppelspur, Strauß und Sandflughuhn Krallen, Chamäleon kleine
 * Krallen; andere Arten (Gäste) nach ihrer Gangart
 */
const SAND_PRINTS: Readonly<Record<SandSpeciesId, PrintKind>> = {
  kamel: 'huf',
  fennek: 'tatze',
  springmaus: 'hoppel',
  strauss: 'kralle',
  sandflughuhn: 'kralle',
  oryx: 'huf',
  klippschliefer: 'tatze',
  chamaeleon: 'kralle',
};
const kindOf = (species: SpeciesId): PrintKind =>
  (SAND_PRINTS as Partial<Record<SpeciesId, PrintKind>>)[species] ?? printOf(SPECIES[species].gait);

/** Spuren der Wüste im Sand (eine für das Spiel; 2D zeichnet sie, der 3D-Teil liest `seen`) */
export const sandPrints = new FootPrints({ soft, kindOf, rgb: SPUR_RGB, alpha: ALPHA });
