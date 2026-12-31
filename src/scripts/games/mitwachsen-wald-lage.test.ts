// Der Wald weicht selbst aus (`Region.yields`, #147 Aufgabe 1, Plan docs/games/waldwelt.md): Mit ihm liegen die
// früheren Welten (Wolken- und Lava-Welt) und die Grotte dort, wo sie ohne ihn liegen. Die Grotte steht in `REGIONS`
// nach ihm; er meidet, was sie ohne ihn belegt (`takenAfter`), auch wenn er dafür neben seinen Gang rückt, und dann
// sucht sie ihren Platz, als gäbe es ihn nicht. Gezählt mit `kesselPlace` (ohne die Welt zu bauen), im tiefen Lauf über
// alle Seeds 1–900. Hier im Kern statt in worlds/wald/, wie mitwachsen-lava-weg.test.ts. Seit der Freischaltung
// (Aufgabe 12, `WALD_LIVE` an) nimmt `tryLive('wald', false)` nur den Blick hinein zurück; die Welt ohne Wald baut dieser
// Test deshalb mit `withoutLive('wald', …)`, damit der Vergleich nicht leer läuft.
import { describe, expect, it } from 'vitest';
import { withoutLive } from '../../data/games/mitwachsen-live';
import type { GateId, Point } from '../../data/games/mitwachsen';
import { DIRS } from '../../lib/games/front';
import { canStep, createWorld, kesselPlace, type World } from './mitwachsen-world';
import {
  DEEP,
  HOEHLE_PACK,
  LAVA_PACK,
  SAMPLE_SEEDS,
  WALD_PACK,
  WOLKEN_PACK,
  seedChunks,
  seedRange,
  seedsFor,
} from './test-worlds';

/**
 * Seeds, in denen Wolken- oder Lava-Welt in Aufgabe 0 wegen einer Gegend `wald` neben ihren Gang rückten (Wege vom Gang
 * zum Bett bis 187 Schritte); seit `Region.yields` liegen sie dort, wo sie ohne den Wald liegen
 */
const MOVED = [16, 82, 123, 176, 333, 510, 533, 741, 829, 140, 155, 341, 588, 590, 666, 761, 877];

/**
 * Vom Vater angenommen am 11.12.2026 (#147, „So lassen“): Seeds, in denen die Grotte mit dem Wald doch rückt. Dort läge der
 * Wald gerade hinter seinem Gang auf ihr, und neben dem Gang findet er keinen Platz (gesucht bis `YIELD_REACH` Felder
 * Steg). Je Seed der Weg vom Ende des Höhlengangs bis neben das Höhlenbett ohne und mit Wald (gemessen). Über 80
 * Schritte liegt das Höhlenbett mit dem Wald nur dort, wo es schon ohne ihn darüber lag (861, 94, 571, 592, 310, 722)
 */
const GROTTE_MOVES: ReadonlyMap<number, readonly [number, number]> = new Map([
  [861, [114, 180]],
  [94, [104, 183]],
  [571, [90, 179]],
  [592, [90, 104]],
  [310, [88, 93]],
  [722, [88, 91]],
  [178, [46, 66]],
  [495, [37, 55]],
  [450, [38, 53]],
  [356, [38, 52]],
  [777, [38, 51]],
]);
/** So weit hinter ihrem Gang darf das Höhlenbett liegen (Entwurf D: „kein Feld weiter als 80 Schritte“, wie in #96) */
const GROTTE_WALK = 80;

const key = ([x, y]: Point) => `${x},${y}`;

/** Lage der Welt eines Pakets mit und ohne Wald (`WALD_LIVE`): Bett, Lage neben dem Gang und alle ihre Felder */
function both(seed: number, pack: typeof HOEHLE_PACK) {
  const where = () => {
    const p = kesselPlace(seed, pack) as { bed: Point; cells: readonly Point[]; side?: number };
    return `${key(p.bed)} ${p.side ?? 0} ${p.cells.length} ${p.cells.map(key).join(';')}`;
  };
  // ohne die Wüste (seit #217 Aufgabe 14 an), ohne die Wasserwelt (seit #235 W12 an) und ohne den Pilzwald (seit #298
  // PZ15 an): Dieser Test misst, was der Wald verschiebt; Wüste, Wasserwelt und Pilzwald rücken die Grotte in eigenen
  // Seeds (mitwachsen-sand-live.test.ts, mitwachsen-wasser-live.test.ts, mitwachsen-pilz-live.test.ts; mit dem Pilzwald
  // in 114, 336 und 805), dort meidet die Grotte dann auch den Wald
  return withoutLive('pilze', () =>
    withoutLive('wasser', () => withoutLive('sand', () => ({ without: withoutLive('wald', where), within: where() }))),
  );
}

describe('Der Wald weicht selbst aus (`Region.yields`): frühere Welten bleiben, wo sie ohne ihn liegen', () => {
  it.each(seedChunks(seedsFor([...seedRange(1, 100), ...MOVED], [...SAMPLE_SEEDS, 16, 123, 588, 761]), 40))(
    'Seeds $label: Wolken- und Lava-Welt liegen mit und ohne Wald gleich',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds)
        for (const pack of [WOLKEN_PACK, LAVA_PACK]) {
          const { without, within } = both(seed, pack);
          if (within !== without) bad.push(`Seed ${seed}: ${pack.id} liegt mit dem Wald anders`);
        }
      expect(bad).toEqual([]);
    },
  );
});

describe('Die Grotte liegt mit dem Wald, wo sie ohne ihn liegt (`yieldsClear`)', () => {
  it.each(seedChunks(seedsFor(seedRange(1, 900), [...SAMPLE_SEEDS, 339, 861, 23]), 50))(
    'Seeds $label: Lage und Felder der Grotte mit und ohne Wald gleich, außer in `GROTTE_MOVES`',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const { without, within } = both(seed, HOEHLE_PACK);
        if ((within === without) !== !GROTTE_MOVES.has(seed))
          bad.push(`Seed ${seed}: Grotte ${within === without ? 'bleibt' : 'rückt'}`);
      }
      expect(bad).toEqual([]);
    },
  );

  /** Schritte zu Fuß vom Ende des Höhlengangs bis neben das Höhlenbett (-1 ohne Weg) */
  function grotteWalk(w: World): number {
    const g = w.gates.get('hoehle')!;
    const from: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
    const goal = w.homes.hoehle.bed;
    const open: GateId[] = ['hoehle', 'wald'];
    const seen = new Map([[key(from), 0]]);
    const queue: Point[] = [from];
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]!;
      const d = seen.get(key(p))!;
      if (Math.abs(p[0] - goal[0]) + Math.abs(p[1] - goal[1]) === 1) return d + 1;
      for (const [dx, dy] of Object.values(DIRS)) {
        const q: Point = [p[0] + dx, p[1] + dy];
        if (seen.has(key(q)) || !canStep(w, open, ...p, ...q)) continue;
        seen.set(key(q), d + 1);
        queue.push(q);
      }
    }
    return -1;
  }

  // nur im tiefen Lauf: je Seed zwei ganze Welten mit Grotte
  it.each(seedChunks(DEEP ? [...GROTTE_MOVES.keys()] : [861], 4))(
    'Seeds $label: rückt die Grotte doch, liegt ihr Bett mit dem Wald nur dort über 80 Schritte, wo es schon ohne ihn lag',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const [, max] = GROTTE_MOVES.get(seed)!; // die Seeds kommen aus `GROTTE_MOVES`
        const without = withoutLive('wald', () => grotteWalk(createWorld(seed, [HOEHLE_PACK])));
        const within = grotteWalk(createWorld(seed, [HOEHLE_PACK, WALD_PACK]));
        const limit = without <= GROTTE_WALK ? GROTTE_WALK : max;
        if (within < 0 || within > limit)
          bad.push(`Seed ${seed}: ${without} → ${within} Schritte (höchstens ${limit})`);
      }
      expect(bad).toEqual([]);
    },
  );
});
