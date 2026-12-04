// Die acht Tiere der Lava-Welt (Plan docs/games/lavawelt.md, Aufgabe 3 „Alle acht Tierarten“, #96) – rein und
// deterministisch: Wohnorte und Lieblingsorte (`spawnsOf`, nach dem Muster der Wolkenwelt, worlds/wolken/
// mitwachsen-wolken-haunts.ts) und die Begegnung: Zu jeder Art, die das Kind noch nicht getroffen hat, führt Glitzi
// (sonst der Funkelfreund), je an den Lieblingsort ihres ersten Tiers (`MEET_SIGHTS`); dort ruft sie leise mit ihrer
// eigenen Stimme (`meetScore`). Gefunden, sobald ein Tier der Art getroffen ist. Alle acht vom ersten Besuch an
// (Entscheidung 1 „Alles auf einmal“). Kein Gold, kein Zeichen auf der Karte. Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { REGIONS, animalId, speciesOf, type Point, type Region } from '../../../../data/games/mitwachsen';
import { LAVA_SPECIES, type LavaSpeciesId } from '../../../../data/games/mitwachsen-lava';
import { LAVA, type LavaHaunt } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { Sight } from '../../mitwachsen-sight';
import { findSpawns } from '../../mitwachsen-spawns';
import type { Scored } from '../../sfx';

const LAVA_REGION = REGIONS.find((r) => r.id === 'lava')!; // die Gegend gibt es immer (mitwachsen.ts)
const d2 = (p: Point, q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

/** Die Arten der Lava-Welt in der Reihenfolge der Leiste */
export const LAVA_IDS = Object.keys(LAVA_SPECIES) as LavaSpeciesId[];

/**
 * Wohnorte der Tiere der Lava-Welt (Kennung → Feld): Das erste Tier jeder Art wohnt an seinem Lieblingsort
 * (`LAVA.animals`): am Platz `at` [quer, vom Tor weg] bzw. am nächsten Ding der Art `near` und dort auf dem nächsten
 * Wohnplatz (`spots`: erreichbar, nicht Wiese, nichts darauf, nicht im Ring des Stapftopfs, nicht auf Brücke oder freien
 * Plätzen). Die anderen drei verteilt der Seed über die ganze Welt (`findSpawns`)
 */
export function spawnsOf(
  seed: number,
  at: (u: number, o: number) => Point,
  bed: Point,
  map: ReadonlyMap<string, Cell>,
  realm: ReadonlySet<string>,
  spots: readonly Point[],
): Map<string, Point> {
  const things = (near: NonNullable<LavaHaunt['near']>) =>
    [...realm].flatMap((k) => {
      if (map.get(k)?.deco !== near) return [];
      const [x, y] = k.split(',').map(Number) as [number, number];
      return [[x, y] as Point];
    });
  const animals = (LAVA.animals as readonly LavaHaunt[]).map(({ species, at: spot, near }) => {
    const want = at(...spot);
    const target = near ? (nearest(things(near), want) ?? want) : want;
    return { species, at: [target[0] - bed[0], target[1] - bed[1]] as Point };
  });
  const region: Region = { ...LAVA_REGION, animals };
  return findSpawns(seed, region, spots, bed);
}

/** Das Feld unter `cells`, das `p` am nächsten liegt (bei Gleichstand das erste) */
const nearest = (cells: readonly Point[], p: Point) =>
  cells.reduce<Point | undefined>((a, c) => (!a || d2(c, p) < d2(a, p) ? c : a), undefined);

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer) */
const LAVA_SPECIES_MARK = '#ffe9a8';

/** Kennung der Begegnung einer Art (steht im Spielstand unter `found`, sobald gefunden) */
export const meetId = (species: LavaSpeciesId) => `lava:${species}`;

/**
 * Begegnung je Art: lockt am Tagesplatz ihres ersten Tiers, bis ein Tier der Art getroffen ist. Jeden Morgen setzt
 * `scatter` es bis `SCATTER.lava.haunt` Felder neben seinen Lieblingsort und merkt den Platz in `spawn`; dorthin kehrt
 * es den ganzen Tag zurück, so führt Glitzi zum Tier und nicht auf ein leeres Feld (ohne das Tier: der Wohnort der
 * Welt). Zuerst zum nächsten vom Bett aus, wie jede Sehenswürdigkeit
 */
export const MEET_SIGHTS: readonly Sight[] = LAVA_IDS.map((species): Sight => ({
  id: meetId(species),
  cells: (world, s) => {
    const id = animalId('lava', species);
    const p = s.animals.find((a) => a.id === id)?.spawn ?? world.spawns.get(id);
    return p ? [[p[0], p[1]]] : [];
  },
  done: (s) => s.met.some((id) => id.startsWith('lava:') && speciesOf(id) === species),
  call: (_, [x, y]) => ({ type: 'meet', x, y, voice: species }),
  color: LAVA_SPECIES_MARK,
  marks: () => [], // Tiere bekommen kein Zeichen auf der Karte (sie laufen umher)
}));

/** Der Ruf einer Art, die noch niemand getroffen hat: ihre eigene Stimme, leise */
export function meetScore(species: string): Scored[] {
  const tone = (LAVA_SPECIES as Partial<Record<string, (typeof LAVA_SPECIES)[LavaSpeciesId]>>)[species]?.tone;
  if (!tone) return [];
  return tone.notes.map((hz, i): Scored => [hz, tone.len, tone.wave, 0.05, tone.slide ?? 1, i * (tone.len + tone.gap)]);
}
