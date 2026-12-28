// Die acht Tierarten des Pilzwalds (Plan docs/games/pilzwelt.md, PZ6 „Tiere“, #298; Konzept „Tiere: 8 Arten zu je 4“)
// – rein und deterministisch, nach dem Muster der Wasserwelt (worlds/wasser/mitwachsen-wasser-tiere.ts): Wohnorte und
// Lieblingsorte (`spawnsOf`: das erste Tier jeder Art an seinem eigenen Ort, `PILZE.animals`) und die Begegnung: Zu
// jeder Art, die das Kind noch nicht getroffen hat, führt Glitzi (sonst der Funkelfreund), je zum nächsten Tier der
// Art, wo es gerade ist (`MEET_SIGHTS`, aus dem gemeinsamen Modul mitwachsen-meet.ts). Getroffen wird nach der gebauten
// Regel: Hineinlaufen, das Tier singt einmal mit seinem Ton, zählt als getroffen (`met`, die Leiste hakt die Art ab),
// folgt und zieht am Pilzbett ein. Die Begegnung ruft höchstens einmal je Spieltag mit der Stimme der Art, leise
// (`meetScore`). Alle acht an Land, alle vom ersten Besuch an. Kein Gold, kein Zeichen auf der Karte. Teil des
// Welt-Pakets des Pilzwalds.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Tiere)

import { REGIONS, type Point, type Region } from '../../../../data/games/mitwachsen';
import { PILZE_SPECIES, type PilzeSpeciesId } from '../../../../data/games/mitwachsen-pilze';
import { PILZE, type PilzHaunt } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { meetScoreOf, meetSights } from '../../mitwachsen-meet';
import { findSpawns } from '../../mitwachsen-spawns';

const PILZE_AREA = REGIONS.find((r) => r.id === 'pilze')!; // die Gegend gibt es immer (mitwachsen.ts)

/** Die Arten des Pilzwalds in der Reihenfolge der Leiste */
export const PILZE_IDS = Object.keys(PILZE_SPECIES) as PilzeSpeciesId[];

/**
 * Wohnorte der Tiere (Kennung → Feld): Das erste Tier jeder Art wohnt an seinem Lieblingsort (`PILZE.animals`, Platz
 * `at` [quer, nach Norden]) auf dem nächsten Wohnplatz (`spots`: erreichbar, nicht die Wiese am Pilzbett, nichts
 * darauf, nicht auf dem Erdpfad vom Gang). Die anderen drei verteilt der Seed über die ganze Welt (`findSpawns`)
 */
export function spawnsOf(
  seed: number,
  at: (u: number, v: number) => Point,
  bed: Point,
  spots: readonly Point[],
): Map<string, Point> {
  const animals = PILZE_AREA.animals.map((a) => {
    const haunt = (PILZE.animals as readonly PilzHaunt[]).find((h) => h.species === a.species);
    if (!haunt) return a;
    const want = at(...haunt.at);
    return { ...a, at: [want[0] - bed[0], want[1] - bed[1]] as Point };
  });
  const region: Region = { ...PILZE_AREA, animals };
  return findSpawns(seed, region, spots, bed);
}

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer): helles Moos-Lila, kein Gold */
export const PILZE_SPECIES_MARK = '#ddd2f6';

/** Begegnung je Art (gemeinsames Modul mitwachsen-meet.ts, wie in der Wasserwelt) */
export const MEET_SIGHTS = meetSights('pilze', PILZE_IDS, PILZE_SPECIES_MARK);

/** Der Ruf einer Art des Pilzwalds, die noch niemand getroffen hat: ihre eigene Stimme, leise */
export const meetScore = meetScoreOf(PILZE_SPECIES);
