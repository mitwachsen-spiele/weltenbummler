// Die acht Tierarten der Wald-Welt „Der Baumwald“ (Plan docs/games/waldwelt.md, Aufgabe 4 „Alle acht Tierarten“, #147;
// Entwurf Abschnitt A) – rein und deterministisch: Wohnorte und Lieblingsorte (`spawnsOf`, nach dem Muster der
// Lava-Welt, worlds/lava/mitwachsen-lava-tiere.ts; jede Art wohnt an ihrem eigenen Ort), die Sitzplätze der jungen
// Spechte vor ihren Löchern im Riesenbaum (`placeHoles`) und die Begegnung: Zu jeder Art, die das Kind noch nicht
// getroffen hat, führt Glitzi (sonst der Funkelfreund), je zum nächsten Tier der Art, wo es gerade ist (`MEET_SIGHTS`).
// Getroffen wird nach der gebauten Regel: Hineinlaufen, das Tier singt einmal mit seinem Ton, zählt als getroffen,
// folgt und zieht auf der Wiese am Waldbett ein. Die Begegnung ruft höchstens einmal je Spieltag mit der Stimme der Art,
// leise (`Sight.once`, `meetScore`). Alle acht vom ersten Besuch an. Kein Gold, kein Zeichen auf der Karte. Dazu, ob
// ein Eichelhäher auf der Wiese wohnt (`jayHome`: dann liegen morgens Eicheln im Futtertrog). Teil des Welt-Pakets der
// Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Tiere)

import { REGIONS, animalId, speciesOf, type Point, type Region } from '../../../../data/games/mitwachsen';
import { WALD_SPECIES, type WaldSpeciesId } from '../../../../data/games/mitwachsen-wald';
import { WALD, type WaldHaunt } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { Sight, Sighted } from '../../mitwachsen-sight';
import { findSpawns } from '../../mitwachsen-spawns';
import type { Scored } from '../../sfx';
import { HOLES } from './mitwachsen-wald-baum-look';

const WALD_REGION = REGIONS.find((r) => r.id === 'wald')!; // die Gegend gibt es immer (mitwachsen.ts)
const d2 = (p: Point, q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const key = (x: number, y: number) => `${x},${y}`;

/** Die Arten der Wald-Welt in der Reihenfolge der Leiste */
export const WALD_IDS = Object.keys(WALD_SPECIES) as WaldSpeciesId[];

/**
 * Wohnorte der Tiere der Wald-Welt (Kennung → Feld): Das erste Tier jeder Art wohnt an seinem Lieblingsort
 * (`WALD.animals`): am Platz `at` [quer, vom Riesenbaum weg] bzw. am nächsten Ding der Art `near` und dort auf dem
 * nächsten Wohnplatz (`spots`: erreichbar, nicht Wiese, nichts darauf, nicht auf dem Weg vom Gang, nicht an der Station
 * der Eichelgondel). Die anderen drei verteilt der Seed über die ganze Welt (`findSpawns`)
 */
export function spawnsOf(
  seed: number,
  at: (u: number, v: number) => Point,
  bed: Point,
  map: ReadonlyMap<string, Cell>,
  realm: ReadonlySet<string>,
  spots: readonly Point[],
): Map<string, Point> {
  const things = (near: NonNullable<WaldHaunt['near']>) =>
    [...realm].flatMap((k) => {
      const [x, y] = k.split(',').map(Number) as [number, number];
      return map.get(k)?.deco === near ? [[x, y] as Point] : [];
    });
  const animals = (WALD.animals as readonly WaldHaunt[]).map(({ species, at: spot, near }) => {
    const want = at(...spot);
    const target = near ? (nearest(things(near), want) ?? want) : want;
    return { species, at: [target[0] - bed[0], target[1] - bed[1]] as Point };
  });
  const region: Region = { ...WALD_REGION, animals };
  return findSpawns(seed, region, spots, bed);
}

/** Das Feld unter `cells`, das `p` am nächsten liegt (bei Gleichstand das erste) */
const nearest = (cells: readonly Point[], p: Point) =>
  cells.reduce<Point | undefined>((a, c) => (!a || d2(c, p) < d2(a, p) ? c : a), undefined);

/** Ein Sitzplatz vor einem Spechtloch: Feld und Blick vom Stamm weg */
export type Hole = { at: Point; dir: Dir };

/**
 * Die Felder vor den vier Spechtlöchern (`HOLES`, Aufgabe 3) im Raster der Karte: vor den beiden Löchern vorn (Süden im
 * Bild, Blick `s`), links (`w`) und rechts (`e`). Der Stamm (`riesenstamm`, `WALD.tree.trunk` × `trunk`) liegt wie im
 * Bild immer achsengleich, die Löcher sitzen an seinen Flächen zum Betrachter hin, in jeder Lage des Tors
 */
export function holesOf(map: ReadonlyMap<string, Cell>, realm: ReadonlySet<string>): Hole[] {
  const trunk = [...realm].filter((k) => map.get(k)?.deco === 'riesenstamm').map((k) => k.split(',').map(Number));
  if (!trunk.length) return [];
  const x0 = Math.min(...trunk.map(([x]) => x!));
  const y0 = Math.min(...trunk.map(([, y]) => y!));
  const n = WALD.tree.trunk;
  return HOLES.map(({ face, at }): Hole => {
    if (face === 'front') return { at: [x0 + at, y0 + n], dir: 's' };
    return face === 'west' ? { at: [x0 - 1, y0 + at], dir: 'w' } : { at: [x0 + n, y0 + at], dir: 'e' };
  });
}

/** So hoch über dem Loch sitzt der Kopf des jungen Spechts (das Loch ist 0,52 Blöcke hoch) */
const PEEK_LIFT = 0.12;

/**
 * Die Sitzplätze der jungen Spechte (Entwurf A: „Spechtlöcher im Riesenbaum, ein Loch je Tier“): Jedes Feld vor einem
 * Spechtloch, auf dem man steht, wird ein Sitzplatz (`Cell.perch`) auf Höhe des Lochs mit Blick vom Stamm weg
 * (`Cell.perchDir`). Dort schaut ein junger Specht aus dem Loch, bis man ihn trifft (Hineinlaufen, wie bei jedem Tier);
 * dann kommt er herunter und folgt. Das Feld bleibt begehbar
 */
export function placeHoles(map: Map<string, Cell>, realm: ReadonlySet<string>) {
  const h = map.get([...realm].find((k) => map.get(k)?.deco === 'riesenstamm') ?? '')?.h;
  if (h === undefined) return;
  for (const { at, dir } of holesOf(map, realm)) {
    const c = map.get(key(...at));
    if (!c || c.solid || c.ground === 'water' || c.region !== 'wald') continue;
    map.set(key(...at), { ...c, perch: h - c.h + WALD.tree.holeAt + PEEK_LIFT, perchDir: dir });
  }
}

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer) */
const WALD_SPECIES_MARK = '#e8f0c8';

/** Kennung der Begegnung einer Art (steht im Spielstand unter `found`, sobald gefunden) */
export const meetId = (species: WaldSpeciesId) => `wald:${species}`;

/** Tagesplatz des ersten Tiers einer Art (`spawn`), sonst sein Wohnort in der Welt */
function daySpot(world: Parameters<Sight['cells']>[0], s: Sighted, species: WaldSpeciesId): Point | undefined {
  const id = animalId('wald', species);
  const p = s.animals.find((a) => a.id === id)?.spawn ?? world.spawns.get(id);
  return p && [p[0], p[1]];
}

/**
 * Begegnung je Art: lockt dort, wo ein Tier der Art gerade ist, bis eines getroffen ist (wie in der Lava-Welt): Die
 * Felder sind die Tiere der Art, die frei in der Wald-Welt umherlaufen oder an ihrem Sitzplatz warten (nicht in der
 * Luft, nicht zu Hause); das Hinführen nimmt das der Figur nächste (`goalsOf`) und führt weiter, wenn es weiterläuft
 * (`roams`). Ohne ein solches Tier: der Tagesplatz des ersten, sonst der Wohnort der Welt. Zuerst zum nächsten vom Bett
 * aus; die Reihenfolge zählt nach dem festen Tagesplatz (`order`). Höchstens ein leiser Ruf je Spieltag (`once`)
 */
export const MEET_SIGHTS: readonly Sight[] = WALD_IDS.map((species): Sight => ({
  id: meetId(species),
  cells: (world, s) => {
    const live = s.animals.filter(
      (a) =>
        a.id.startsWith('wald:') &&
        speciesOf(a.id) === species &&
        (a.mode === 'wander' || a.mode === 'wait') &&
        !a.aloft &&
        world.realm(a.x, a.y) === 'wald',
    );
    if (live.length) return live.map((a): Point => [a.x, a.y]);
    const p = daySpot(world, s, species);
    return p ? [p] : [];
  },
  roams: true,
  once: true,
  order: (world, s) => daySpot(world, s, species),
  done: (s) => s.met.some((id) => id.startsWith('wald:') && speciesOf(id) === species),
  call: (_, [x, y]) => ({ type: 'meet', x, y, voice: species }),
  color: WALD_SPECIES_MARK,
  marks: () => [], // Tiere bekommen kein Zeichen auf der Karte (sie laufen umher)
}));

/** Der Ruf einer Art, die noch niemand getroffen hat (einmal, wenn das Kind in Hörweite kommt): ihre eigene Stimme, leise */
export function meetScore(species: string): Scored[] {
  const tone = (WALD_SPECIES as Partial<Record<string, (typeof WALD_SPECIES)[WaldSpeciesId]>>)[species]?.tone;
  if (!tone) return [];
  return tone.notes.map((hz, i): Scored => [hz, tone.len, tone.wave, 0.05, tone.slide ?? 1, i * (tone.len + tone.gap)]);
}

/**
 * Wohnt ein Eichelhäher auf der Wiese am Waldbett (Entwurf A: „Wohnt er am Bett, legt er jeden Morgen sichtbar Eicheln
 * in den Futtertrog“)? Dann liegen Eicheln im Futtertrog der Wald-Welt (Bild, mitwachsen-wald-tiere-look.ts); sonst
 * bleibt der Trog, wie er ist
 */
export const jayHome = (s: { animals: readonly { id: string; mode: string; realm: string }[] }) =>
  s.animals.some((a) => a.mode === 'home' && a.realm === 'wald' && speciesOf(a.id) === 'eichelhaeher');
