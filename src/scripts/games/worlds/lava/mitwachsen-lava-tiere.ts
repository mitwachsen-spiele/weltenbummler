// Die acht Feuerwesen der Lava-Welt (Plan docs/games/lavawelt.md, Aufgabe 3 „Alle acht Tierarten“, #96; seit #137
// Aufgabe 5 „Acht Feuerwesen“) – rein und deterministisch: Wohnorte und Lieblingsorte (`spawnsOf`, nach dem Muster der
// Wolkenwelt, worlds/wolken/mitwachsen-wolken-haunts.ts; jedes Wesen wohnt an seinem Ort) und die Begegnung: Zu jeder
// Art, die das Kind noch nicht getroffen hat, führt Glitzi (sonst der Funkelfreund), je zum nächsten Tier der Art, wo es
// gerade umherläuft (`MEET_SIGHTS`). Die Wesen zeigen sich, statt zu rufen (#125 Aufgabe 5, Begegnung A): über ihnen
// ein warmer Schimmer (mitwachsen-lava-tiere-look.ts), und nur einmal je Spieltag, wenn das Kind zum ersten Mal in
// Hörweite kommt, ihre eigene Stimme, leise (`Sight.once`, `meetScore`). Gefunden, sobald ein Tier der Art getroffen
// ist. Alle acht vom ersten Besuch an (Entscheidung 1 „Alles auf einmal“). Kein Gold, kein Zeichen auf der Karte. Die
// beiden Lavaschwimmer (`LAVA_SWIMMERS`) laufen nie umher: Ihre Begegnung steht in mitwachsen-lava-schwimmer.ts. Teil
// des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { REGIONS, animalId, speciesOf, type Point, type Region } from '../../../../data/games/mitwachsen';
import { LAVA_SPECIES, LAVA_SWIMMERS, type LavaSpeciesId } from '../../../../data/games/mitwachsen-lava';
import { LAVA, type LavaHaunt } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { Sight, Sighted } from '../../mitwachsen-sight';
import { findSpawns } from '../../mitwachsen-spawns';
import type { Scored } from '../../sfx';

const LAVA_REGION = REGIONS.find((r) => r.id === 'lava')!; // die Gegend gibt es immer (mitwachsen.ts)
const d2 = (p: Point, q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

/** Die Arten der Lava-Welt in der Reihenfolge der Leiste */
export const LAVA_IDS = Object.keys(LAVA_SPECIES) as LavaSpeciesId[];
/** Die sechs Arten, deren Tiere an Land umherlaufen (ohne die Lavaschwimmer) */
export const LAND_IDS = LAVA_IDS.filter((id) => !(LAVA_SWIMMERS as readonly string[]).includes(id));

/**
 * Wohnorte der Tiere der Lava-Welt (Kennung → Feld): Das erste Tier jeder Art wohnt an seinem Lieblingsort
 * (`LAVA.animals`): am Platz `at` [quer, vom Tor weg] bzw. am nächsten Ding der Art `near` und dort auf dem nächsten
 * Wohnplatz (`spots`: erreichbar, nicht Wiese, nichts darauf, nicht auf dem Ring des Rundwegs, nicht auf freien
 * Plätzen). Die anderen drei verteilt der Seed über die ganze Welt (`findSpawns`). Die Lavaschwimmer haben keine
 * Tiere (`herd` 0 wie in `REGIONS`), also auch keinen Wohnort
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
      const c = map.get(k);
      const [x, y] = k.split(',').map(Number) as [number, number];
      // die Glutpfütze im Hof: Lava nah am Bett (sonst liegt dort keine)
      const puddle = c?.ground === 'lava' && Math.max(Math.abs(x - bed[0]), Math.abs(y - bed[1])) <= LAVA.home + 1;
      return (near === 'pfuetze' ? puddle : c?.deco === near) ? [[x, y] as Point] : [];
    });
  const animals = (LAVA.animals as readonly LavaHaunt[]).map(({ species, at: spot, near }) => {
    const want = at(...spot);
    const target = near ? (nearest(things(near), want) ?? want) : want;
    const herd = LAVA_REGION.animals.find((a) => a.species === species)?.herd; // die Lavaschwimmer: keins
    return { species, at: [target[0] - bed[0], target[1] - bed[1]] as Point, ...(herd !== undefined && { herd }) };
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

/** Tagesplatz des ersten Tiers einer Art (`spawn`), sonst sein Wohnort in der Welt */
function daySpot(world: Parameters<Sight['cells']>[0], s: Sighted, species: LavaSpeciesId): Point | undefined {
  const id = animalId('lava', species);
  const p = s.animals.find((a) => a.id === id)?.spawn ?? world.spawns.get(id);
  return p && [p[0], p[1]];
}

/**
 * Begegnung je Art an Land (die Lavaschwimmer: mitwachsen-lava-schwimmer.ts): lockt dort, wo ein Tier der Art gerade ist, bis eines getroffen ist (Nachtrag zu #96: Die Tiere
 * laufen tagsüber umher, gemessen bis 9 Felder vom Tagesplatz; Glitzi führte auf ein leeres Feld). Die Felder sind
 * die Tiere der Art, die frei in der Lava-Welt umherlaufen (nicht in der Luft, nicht zu Hause); das Hinführen nimmt das
 * der Figur nächste (`goalsOf`) und führt weiter, wenn es weiterläuft (`roams`). Ohne ein solches Tier: der Tagesplatz
 * des ersten (`spawn`), sonst der Wohnort der Welt. Zuerst zum nächsten vom Bett aus, wie jede Sehenswürdigkeit; die
 * Reihenfolge zählt nach diesem festen Tagesplatz (`order`), nicht nach den Tieren, die umherlaufen. Sie zeigen sich,
 * statt zu rufen (`once`, #125 Aufgabe 5): höchstens ein leiser Ruf je Spieltag
 */
export const MEET_SIGHTS: readonly Sight[] = LAND_IDS.map((species): Sight => ({
  id: meetId(species),
  cells: (world, s) => {
    const live = s.animals.filter(
      (a) =>
        a.id.startsWith('lava:') &&
        speciesOf(a.id) === species &&
        (a.mode === 'wander' || a.mode === 'wait') &&
        !a.aloft &&
        world.realm(a.x, a.y) === 'lava',
    );
    if (live.length) return live.map((a): Point => [a.x, a.y]);
    const p = daySpot(world, s, species);
    return p ? [p] : [];
  },
  roams: true,
  once: true,
  order: (world, s) => daySpot(world, s, species),
  done: (s) => s.met.some((id) => id.startsWith('lava:') && speciesOf(id) === species),
  call: (_, [x, y]) => ({ type: 'meet', x, y, voice: species }),
  color: LAVA_SPECIES_MARK,
  marks: () => [], // Tiere bekommen kein Zeichen auf der Karte (sie laufen umher)
}));

/** Der Ruf einer Art, die noch niemand getroffen hat (einmal, wenn das Kind in Hörweite kommt): ihre eigene Stimme, leise */
export function meetScore(species: string): Scored[] {
  const tone = (LAVA_SPECIES as Partial<Record<string, (typeof LAVA_SPECIES)[LavaSpeciesId]>>)[species]?.tone;
  if (!tone) return [];
  return tone.notes.map((hz, i): Scored => [hz, tone.len, tone.wave, 0.05, tone.slide ?? 1, i * (tone.len + tone.gap)]);
}
