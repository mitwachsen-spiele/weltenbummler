// Probe der Stelle weit weg (#255 K0, Plan docs/games/geheimorte.md): Mit einem Geheimort in den Gegenden rückt keine
// Welt. Die Gegend der Pyramide steht probehalber als Geheimort im Platz des Biberbaus in `REGIONS` (`far: 'biberbau'`,
// nur in diesem Test, danach wieder wie vorher), die ganze Welt samt Wüste wird gebaut und mit dem Bau ohne Probe
// verglichen: Tore, Lage jeder Welt (`kesselPlace`) und Stege (`stegPlace`) gleich (Verschiebung 0), mit dem Schalter
// aus die ganze Welt gleich (Abdruck), mit Schalter und gemeldeter Tür (die Wüste meldet die Tür ihrer freien Stelle
// als Tür zum Biberbau) jedes Feld außerhalb der Stelle gleich. Über die ganze Karte geprüft wie beim Einbau eines
// Pakets (`World.attach` vergleicht die feste Karte vor und nach dem Einbau, Feld für Feld). Wie die Abdruck-Tests
// der Schalter (mitwachsen-pyramide-live.test.ts) baut er die Welt je Seed ganz (viermal, im Container etwa 6 s je
// Seed), darum nicht über 1–900, sondern über die Seeds, in denen die Welten am weitesten hinaus rücken; die Lage über
// 1–900 prüfen mitwachsen-welten-ferne.test.ts und mitwachsen-abstand-ferne.test.ts (docs/games/geheimorte.md).
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, type Region } from '../../data/games/mitwachsen';
import { FERNE, inFerne } from '../../data/games/mitwachsen-geheimorte';
import { tryInside, tryLive } from '../../data/games/mitwachsen-live';
import { CHUNK } from '../../lib/games/chunks';
import { createWorld, gatePlaces, kesselPlace, stegPlace, type World } from './mitwachsen-world';
import type { WorldPack } from './mitwachsen-pack-types';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  DEEP,
  printOf,
} from './test-worlds';

afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

/** Die Wüste, die die Tür ihrer freien Stelle (die der Pyramide) als Tür zum Biberbau meldet (`Kessel.doors`) */
const SAND_DOOR: WorldPack = {
  ...SAND_PACK,
  build: (...a) => {
    const k = SAND_PACK.build!(...a);
    return k.inside ? { ...k, doors: { biberbau: k.inside } } : k;
  },
};
/**
 * Das Paket der Pyramide, das beim Einbau (`World.attach`) die Welt neu bauen lässt: Ein Paket ohne eigene Welt und ohne
 * etwas zu legen übernimmt `attach` sonst ohne Bau. Es legt nichts (`lay` leer), baut also nur seine Etagen
 */
const PYRAMIDE_ATTACH: WorldPack = { ...PYRAMIDE_PACK, lay: () => [], lays: () => true };
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
/** Pakete mit eigener Welt, deren Lage und Steg verglichen werden */
const OWN = [...CHILD, SAND_PACK].filter((p) => p.place && p.gate);

/** `run` mit der Gegend der Pyramide als Geheimort im Platz des Biberbaus, danach `REGIONS` wie vorher */
function withProbe<T>(run: () => T): T {
  const regions = REGIONS as unknown as Region[];
  const i = regions.findIndex((r) => r.id === 'pyramide');
  const real = regions[i]!;
  regions[i] = { ...real, far: 'biberbau' };
  try {
    return run();
  } finally {
    regions[i] = real;
  }
}

/** Lage der Tore, jeder Welt und jedes Stegs, ohne die Welt zu bauen */
const placesOf = (seed: number) =>
  JSON.stringify([
    [...gatePlaces(seed)].map(([id, g]) => [id, g.cells, g.mid, g.out, g.deep]),
    OWN.map((p) => [p.id, kesselPlace(seed, p).cells, stegPlace(seed, p.gate!)]),
  ]);

/** Was eine Welt außer den Feldern hat: Tore, Portale, Klangsteine, Wegsteine, Wohnorte, Welten, Betten */
const restOf = (w: World) =>
  JSON.stringify([
    [...w.gates.keys()],
    [...w.portals].sort(),
    [...w.stones].sort(),
    [...w.waystones].sort(),
    [...w.spawns].sort(),
    w.worlds,
    Object.entries(w.homes).map(([id, h]) => [id, h.bed]),
  ]);

/** Felder außerhalb der Stelle in den Stücken `chunks`, die sich von `a` nach `b` geändert haben */
function changedOutside(a: World, b: World, chunks: readonly string[]): string[] {
  const out: string[] = [];
  for (const c of chunks) {
    const [cx, cy] = c.split(',').map(Number) as [number, number];
    for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y++)
      for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++)
        if (!inFerne(x, y) && JSON.stringify(a.cell(x, y)) !== JSON.stringify(b.cell(x, y))) out.push(`${x},${y}`);
  }
  return out;
}

/**
 * Seeds: 1 und 367 (mit Wüste rückt dort die Grotte am weitesten hinaus); im tiefen Lauf dazu die Seeds der Abdrücke
 * (7, 42, 861), die übrigen Seeds, in denen eine Welt am weitesten hinaus rückt (mit Wüste 640, ohne sie 94 und 96,
 * docs/games/geheimorte.md). Ohne die Regressions-Seeds: Wie ein Abdruck-Test baut die Probe ganze Welten, im tiefen
 * Lauf etwa 50 s (mit ihnen über 100 s im selben Teil wie `mitwachsen-bogen-guard`)
 */
const SEEDS = DEEP ? [1, 7, 42, 94, 96, 367, 640, 861] : [1, 367];

describe('Probe: ein Geheimort in den Gegenden verschiebt keine Welt (Verschiebung 0)', () => {
  it.each(SEEDS)('Seed %i: Tore, Welten und Stege liegen mit der Probe, wo sie ohne sie liegen', (seed) => {
    tryLive('sand');
    expect(withProbe(() => placesOf(seed))).toBe(placesOf(seed));
  });

  it.each(SEEDS)('Seed %i: Schalter aus die ganze Welt gleich; Schalter an und Tür: gebaut nur weit weg', (seed) => {
    tryLive('sand');
    // ohne Probe, ohne das Paket der Pyramide (ohne Schalter ändert es nichts, mitwachsen-pyramide-live.test.ts)
    const real = createWorld(seed, [...CHILD, SAND_PACK], BUILT);
    const off = withProbe(() => createWorld(seed, [...CHILD, SAND_DOOR, PYRAMIDE_PACK], BUILT));
    expect(printOf(off)).toBe(printOf(real));
    expect(restOf(off)).toBe(restOf(real));
    expect(off.worlds).not.toContain('pyramide');
    withProbe(() => {
      tryInside('pyramide');
      const before = createWorld(seed, [...CHILD, SAND_DOOR], BUILT);
      // ohne das Paket des Orts ändert die Probe nichts, auch nicht die gemeldete Tür
      expect(printOf(before)).toBe(printOf(real));
      expect(restOf(before)).toBe(restOf(real));
      const { world: after, chunks } = before.attach(PYRAMIDE_ATTACH);
      expect(after.worlds).toContain('pyramide');
      const bed = after.homes.pyramide.bed;
      expect(inFerne(...bed)).toBe(true); // das Bett des Orts weit weg
      expect(chunks.length).toBeGreaterThan(0);
      // jedes geänderte Stück berührt die Stelle, kein Feld außerhalb ist anders
      for (const c of chunks) {
        const [cx, cy] = c.split(',').map(Number) as [number, number];
        const touches =
          (cx + 1) * CHUNK > FERNE.x0 &&
          cx * CHUNK <= FERNE.x1 &&
          (cy + 1) * CHUNK > FERNE.y0 &&
          cy * CHUNK <= FERNE.y1;
        expect(touches, `Stück ${c}`).toBe(true);
      }
      expect(changedOutside(before, after, chunks)).toEqual([]);
      // alles andere wie ohne den Ort, bis auf die neue Welt und ihr Zuhause
      const drop = (w: World) => JSON.parse(restOf(w)) as unknown[];
      const [a, b] = [drop(before), drop(after)];
      expect(b.slice(0, 5)).toEqual(a.slice(0, 5));
      expect((b[6] as [string, unknown][]).filter(([id]) => id !== 'pyramide')).toEqual(
        (a[6] as [string, unknown][]).filter(([id]) => id !== 'pyramide'),
      );
    });
  });
});
