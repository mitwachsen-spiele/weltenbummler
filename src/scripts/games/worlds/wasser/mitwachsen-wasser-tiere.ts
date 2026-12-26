// Die acht Tierarten der Wasserwelt (Plan docs/games/wasserwelt.md, W5 „Tiere“, #235; Konzept „Tiere: 8 Arten zu je 4“)
// – rein und deterministisch, nach dem Muster der Wüste (worlds/sand/mitwachsen-sand-tiere.ts): Wohnorte und
// Lieblingsorte der sechs Arten an Land (`spawnsOf`: das erste Tier jeder Art an seinem eigenen Ort, `WASSER.animals`)
// und die Begegnung: Zu jeder Art an Land, die das Kind noch nicht getroffen hat, führt Glitzi (sonst der
// Funkelfreund), je zum nächsten Tier der Art, wo es gerade ist (`MEET_SIGHTS`, aus dem gemeinsamen Modul
// mitwachsen-meet.ts). Getroffen wird nach der gebauten Regel: Hineinlaufen, das Tier singt einmal mit seinem Ton, zählt
// als getroffen (`met`, die Leiste hakt die Art ab; die Öffnung der nächsten Welt kann darüber zählen), folgt und zieht
// am Pfahlhaus ein. Die Begegnung ruft höchstens einmal je Spieltag mit der Stimme der Art, leise (`meetScore`). Die
// beiden Schwimmer (Seekuh, Delfin) wohnen nicht an Land: Sie leben an festen Stellen im See
// (mitwachsen-wasser-schwimmer.ts). Alle acht vom ersten Besuch an. Kein Gold, kein Zeichen auf der Karte. Teil des
// Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Tiere)

import { REGIONS, type Point, type Region } from '../../../../data/games/mitwachsen';
import { WASSER_SPECIES, WASSER_SWIMMERS, type WasserSpeciesId } from '../../../../data/games/mitwachsen-wasser';
import { WASSER, type WasserHaunt } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { meetScoreOf, meetSights } from '../../mitwachsen-meet';
import { findSpawns } from '../../mitwachsen-spawns';

const WASSER_AREA = REGIONS.find((r) => r.id === 'wasser')!; // die Gegend gibt es immer (mitwachsen.ts)

/** Die Arten der Wasserwelt in der Reihenfolge der Leiste */
export const WASSER_IDS = Object.keys(WASSER_SPECIES) as WasserSpeciesId[];
/** Die sechs Arten an Land (ohne die Schwimmer) */
export const LAND_IDS = WASSER_IDS.filter((id) => !(WASSER_SWIMMERS as readonly string[]).includes(id));

/**
 * Wohnorte der Tiere an Land (Kennung → Feld): Das erste Tier jeder Art wohnt an seinem Lieblingsort (`WASSER.animals`,
 * Platz `at` [quer, nach Norden]) auf dem nächsten Wohnplatz (`spots`: erreichbar, nicht Wiese am Pfahlhaus, nichts
 * darauf, nicht auf dem Sandweg vom Gang; Stege und Brücke sind keine Wohnplätze). Die anderen drei verteilt der Seed
 * über die ganze Welt (`findSpawns`). Die Schwimmer haben keine (`herd` 0)
 */
export function spawnsOf(
  seed: number,
  at: (u: number, v: number) => Point,
  bed: Point,
  spots: readonly Point[],
): Map<string, Point> {
  const animals = WASSER_AREA.animals.map((a) => {
    const haunt = (WASSER.animals as readonly WasserHaunt[]).find((h) => h.species === a.species);
    if (!haunt) return a;
    const want = at(...haunt.at);
    return { ...a, at: [want[0] - bed[0], want[1] - bed[1]] as Point };
  });
  const region: Region = { ...WASSER_AREA, animals };
  return findSpawns(seed, region, spots, bed);
}

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer): helles Meerblau, kein Gold */
export const WASSER_SPECIES_MARK = '#cfeaf2';

/** Begegnung je Art an Land (gemeinsames Modul mitwachsen-meet.ts, wie in der Wüste) */
export const MEET_SIGHTS = meetSights('wasser', LAND_IDS, WASSER_SPECIES_MARK);

/** Der Ruf einer Art der Wasserwelt, die noch niemand getroffen hat: ihre eigene Stimme, leise */
export const meetScore = meetScoreOf(WASSER_SPECIES);
