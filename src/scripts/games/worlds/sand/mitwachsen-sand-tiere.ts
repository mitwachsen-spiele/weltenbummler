// Die acht Tierarten der Wüstenwelt „Sandwelt“ (Plan docs/games/wuestenwelt.md, Aufgabe 4 „Tiere“, #217; Entwurf Teil C
// „Tiere: 8 Arten zu je 4“) – rein und deterministisch, nach dem Muster der Wald-Welt (worlds/wald/mitwachsen-wald-tiere.ts):
// Wohnorte und Lieblingsorte (`spawnsOf`: jede Art wohnt an ihrem eigenen Ort, `SAND.animals`) und die Begegnung: Zu
// jeder Art, die das Kind noch nicht getroffen hat, führt Glitzi (sonst der Funkelfreund), je zum nächsten Tier der
// Art, wo es gerade ist (`MEET_SIGHTS`). Getroffen wird nach der gebauten Regel: Hineinlaufen, das Tier singt einmal mit
// seinem Ton, zählt als getroffen (`met`, die Leiste hakt die Art ab; die Öffnung der Welt danach, Aufgabe 10, zählt
// darüber), folgt und zieht auf der Wiese am Zeltbett ein. Die Begegnung ruft höchstens einmal je Spieltag mit der
// Stimme der Art, leise (`Sight.once`, `meetScore`). Alle acht vom ersten Besuch an. Kein Gold, kein Zeichen auf der
// Karte. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Tiere)

import { REGIONS, animalId, speciesOf, type Point, type Region } from '../../../../data/games/mitwachsen';
import { SAND_SPECIES, type SandSpeciesId } from '../../../../data/games/mitwachsen-sand';
import { SAND, type SandHaunt } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';
import type { Sight, Sighted } from '../../mitwachsen-sight';
import { findSpawns } from '../../mitwachsen-spawns';
import type { Scored } from '../../sfx';

const SAND_AREA = REGIONS.find((r) => r.id === 'sand')!; // die Gegend gibt es immer (mitwachsen.ts)
const d2 = (p: Point, q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

/** Die Arten der Wüste in der Reihenfolge der Leiste */
export const SAND_IDS = Object.keys(SAND_SPECIES) as SandSpeciesId[];

/**
 * Wohnorte der Tiere der Wüste (Kennung → Feld): Das erste Tier jeder Art wohnt an seinem Lieblingsort
 * (`SAND.animals`): am Platz `at` [quer, nach Norden] bzw. am nächsten Ding der Art `near` und dort auf dem nächsten
 * Wohnplatz (`spots`: erreichbar, nicht Wiese, nichts darauf, nicht auf der Sandspur vom Gang, nicht an einem Halt der
 * Dattelbahn). Die anderen drei verteilt der Seed über die ganze Wüste (`findSpawns`)
 */
export function spawnsOf(
  seed: number,
  at: (u: number, v: number) => Point,
  bed: Point,
  map: ReadonlyMap<string, Cell>,
  realm: ReadonlySet<string>,
  spots: readonly Point[],
): Map<string, Point> {
  const things = (near: NonNullable<SandHaunt['near']>) =>
    [...realm].flatMap((k) => {
      const [x, y] = k.split(',').map(Number) as [number, number];
      return map.get(k)?.deco === near ? [[x, y] as Point] : [];
    });
  const animals = (SAND.animals as readonly SandHaunt[]).map(({ species, at: spot, near }) => {
    const want = at(...spot);
    const target = near ? (nearest(things(near), want) ?? want) : want;
    return { species, at: [target[0] - bed[0], target[1] - bed[1]] as Point };
  });
  const region: Region = { ...SAND_AREA, animals };
  return findSpawns(seed, region, spots, bed);
}

/**
 * Gäste der festen Gruppen (#336 R2, `SAND.gruppen`): Unter jeder Schirmakazie wohnt ein weiteres Tier ihrer Art `gast`
 * (Oryx oder Strauß, das zweite, dritte … der Art), neben der umgefallenen Säule ein weiterer Klippschliefer. Das Feld
 * ist ihr Wohnort und ihr Ruheplatz (`World.rests`): Beim Verteilen bleiben sie nah daran, und ab und zu gehen sie hin
 * und ruhen dort eine Weile (`restSpot` in mitwachsen-roost.ts), sonst laufen sie umher wie alle. Echte Tiere der Art
 * (treffen, folgen, Leiste wie sonst), keine Dopplung. Nur auf einen Wohnplatz (`spots`); wohnt dort schon ein anderes
 * Tier, tauschen die beiden. Liefert die Ruheplätze
 */
export function guestSpawns(
  spawns: Map<string, Point>,
  at: (u: number, v: number) => Point,
  spots: readonly Point[],
): Map<string, Point> {
  const rests = new Map<string, Point>();
  const ok = new Set(spots.map(([x, y]) => `${x},${y}`));
  const next = new Map<SandSpeciesId, number>();
  const { akazien, saeule } = SAND.gruppen;
  const guests: [SandSpeciesId, Point][] = [
    ...akazien.map((a): [SandSpeciesId, Point] => [a.gast, at(a.at[0] + a.shade[0], a.at[1] + a.shade[1])]),
    ['klippschliefer', at(saeule.at[0] + saeule.gast[0], saeule.at[1] + saeule.gast[1])],
  ];
  for (const [species, p] of guests) {
    const n = (next.get(species) ?? 1) + 1;
    next.set(species, n);
    const id = animalId('sand', species, n);
    const was = spawns.get(id);
    if (!was || !ok.has(`${p[0]},${p[1]}`)) continue;
    const other = [...spawns].find(([o, q]) => o !== id && q[0] === p[0] && q[1] === p[1])?.[0];
    if (other) spawns.set(other, was);
    spawns.set(id, p);
    rests.set(id, p);
  }
  return rests;
}

/** Das Feld unter `cells`, das `p` am nächsten liegt (bei Gleichstand das erste) */
const nearest = (cells: readonly Point[], p: Point) =>
  cells.reduce<Point | undefined>((a, c) => (!a || d2(c, p) < d2(a, p) ? c : a), undefined);

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer): heller Sand, kein Gold */
const SAND_SPECIES_MARK = '#f3e6c8';

/** Kennung der Begegnung einer Art (steht im Spielstand unter `found`, sobald gefunden) */
export const meetId = (species: SandSpeciesId) => `sand:${species}`;

/** Tagesplatz des ersten Tiers einer Art (`spawn`), sonst sein Wohnort in der Welt */
function daySpot(world: Parameters<Sight['cells']>[0], s: Sighted, species: SandSpeciesId): Point | undefined {
  const id = animalId('sand', species);
  const p = s.animals.find((a) => a.id === id)?.spawn ?? world.spawns.get(id);
  return p && [p[0], p[1]];
}

/**
 * Begegnung je Art: lockt dort, wo ein Tier der Art gerade ist, bis eines getroffen ist (wie im Wald): Die Felder sind
 * die Tiere der Art, die frei in der Wüste umherlaufen oder warten (nicht in der Luft, nicht zu Hause); das Hinführen
 * nimmt das der Figur nächste (`goalsOf`) und führt weiter, wenn es weiterläuft (`roams`). Ohne ein solches Tier: der
 * Tagesplatz des ersten, sonst der Wohnort der Welt. Zuerst zum nächsten vom Bett aus; die Reihenfolge zählt nach dem
 * festen Tagesplatz (`order`). Höchstens ein leiser Ruf je Spieltag (`once`)
 */
export const MEET_SIGHTS: readonly Sight[] = SAND_IDS.map((species): Sight => ({
  id: meetId(species),
  cells: (world, s) => {
    const live = s.animals.filter(
      (a) =>
        a.id.startsWith('sand:') &&
        speciesOf(a.id) === species &&
        (a.mode === 'wander' || a.mode === 'wait') &&
        !a.aloft &&
        world.realm(a.x, a.y) === 'sand',
    );
    if (live.length) return live.map((a): Point => [a.x, a.y]);
    const p = daySpot(world, s, species);
    return p ? [p] : [];
  },
  roams: true,
  once: true,
  order: (world, s) => daySpot(world, s, species),
  done: (s) => s.met.some((id) => id.startsWith('sand:') && speciesOf(id) === species),
  call: (_, [x, y]) => ({ type: 'meet', x, y, voice: species }),
  color: SAND_SPECIES_MARK,
  marks: () => [], // Tiere bekommen kein Zeichen auf der Karte (sie laufen umher)
}));

/** Der Ruf einer Art, die noch niemand getroffen hat (einmal, wenn das Kind in Hörweite kommt): ihre eigene Stimme, leise */
export function meetScore(species: string): Scored[] {
  const tone = (SAND_SPECIES as Partial<Record<string, (typeof SAND_SPECIES)[SandSpeciesId]>>)[species]?.tone;
  if (!tone) return [];
  return tone.notes.map((hz, i): Scored => [
    hz,
    tone.len,
    tone.wave,
    Math.min(0.05, tone.gain ?? 0.05),
    tone.slide ?? 1,
    i * (tone.len + tone.gap),
  ]);
}
