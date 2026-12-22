// Fußspuren im Schnee der Eis-Welt – nur Bild, nie gespeichert, ohne Einfluss auf die Regeln: Geht die Figur oder ein
// Tier von einem Schneefeld ein Feld weiter, bleibt dort ein Abdruck (Stiefel der Figur, Pinguin-Dreizack, Tatzen,
// Hufe, Hoppelspur, Trippeln, Robbenspur, Krallen; `printOf` je Gangart), der langsam verweht, beim Pustewind und bei
// Schneefall schneller. Ringpuffer und Formen: mitwachsen-tracks.ts, Läufer, 2D-Zeichnung (Haken `View2D.trail`) und
// was gerade zu sehen ist: mitwachsen-footprints.ts (beide generisch). Hier: welcher Boden Abdrücke nimmt, welche Art
// welchen Abdruck macht und die Farbe; der 3D-Teil liest `seen` (view-3d-prints.ts). Teil des Welt-Pakets der Eis-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Was angezeigt wird“, Zeile „Fußspuren“)

import { SPECIES, type SpeciesId } from '../../../../data/games/mitwachsen';
import { FootPrints } from '../../mitwachsen-footprints';
import { printOf, type PrintKind } from '../../mitwachsen-tracks';
import type { Cell } from '../../mitwachsen-world';
import type { Trail } from '../../mitwachsen-view';

const HOOVES: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['rentier', 'moschusochse', 'kuh', 'schaf', 'ziege']);
/** Farbe eines Abdrucks: kühles Blaugrau, wie Schatten im Schnee (kein Gold, kein Weg) */
export const PRINT_RGB = '84,112,140';
const ALPHA = 0.42; // ein frischer Abdruck in 2D

/** Nimmt dieses Feld Abdrücke? Schnee der Eis-Welt, nicht die Rutschspur, keine Klippe */
export const soft = (c: Cell) => c.biome === 'eis' && c.ground === 'snow' && c.region !== 'border' && !c.slide;

/** Abdruck eines Wesens: die Figur mit Stiefeln, ein Tier je Gangart seiner Art */
const kindOf = (species: SpeciesId): PrintKind => printOf(SPECIES[species].gait, HOOVES.has(species));

/** Spuren der Eis-Welt im Schnee (`FootPrints`, mitwachsen-footprints.ts) */
export class Prints extends FootPrints {
  constructor() {
    super({ soft, kindOf, rgb: PRINT_RGB, alpha: ALPHA });
  }
}

/** Die Spuren der Eis-Welt (eine für das Spiel; 2D zeichnet sie, der 3D-Teil liest `seen`) */
export const prints = new Prints();
export const trail: Trail = prints;
