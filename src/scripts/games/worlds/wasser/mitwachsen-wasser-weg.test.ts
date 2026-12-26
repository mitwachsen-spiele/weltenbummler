// Weg vom Ende des Gangs zum Bett der Wasserwelt (#235 W1, Plan docs/games/wasserwelt.md), zu Fuß gezählt: vom Ende
// des Gangs über den Sandweg (gerade oder mit Ecke, wenn die Wasserwelt neben ihrem Gang liegt) bis neben das Bett am
// Pfahlhaus. Im tiefen Lauf über alle Seeds 1–900, sonst über die üblichen Seeds. Damit 900 Seeds in die Frist passen,
// baut der Test nur die Wasserwelt samt Sandweg (`kesselBuild`); dass das derselbe Weg ist wie in der ganzen Welt, prüft
// er an den üblichen Seeds. Konzept („Größe und Lage“): „Bett 8 bis 10 Schritte hinter dem Gang, höchstens 20, gerade
// hinter dem Gang. Daneben dürfen Wege länger sein, das Muschelboot fährt sie“; wie bei der Wüste
// (worlds/sand/mitwachsen-sand-weg.test.ts) gelten die 20 nur gerade hinter dem Gang, wo ihr Platz gleich dort beginnt;
// liegt er weiter draußen, ist der Weg so lang wie der Sandweg plus der Rest von der Mündung (`LONG_STRAIGHT`, gemessen).
// Dazu prüft der Test über alle Seeds, dass das Land der Wasserwelt nirgends eine frühere Welt berührt (`Aside.touches`;
// in W0 noch 209, 745 und 851, seit W1 gelöst mit `Region.rescues`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { DIRS } from '../../../../lib/games/front';
import { standable } from '../../mitwachsen-reach';
import { canStep, kesselBuild, kesselPlace, stegPlace } from '../../mitwachsen-world';
import { SAMPLE_SEEDS, WASSER_PACK, seedChunks, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placeWasser } from './mitwachsen-wasser';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

/**
 * Höchstens so viele Schritte vom Ende des Gangs ins Bett, wo die Wasserwelt gerade hinter ihrem Gang liegt (Konzept:
 * Ziel 8 bis 10, Grenze 20). Gemessen über Seeds 1–900: 16 bis 19 in 162 Seeds, außer in `LONG_STRAIGHT`; 8 bis 10 geht
 * nicht, der Boden beginnt 5 Reihen hinter dem Rand des Raums (`aside` 5) und der Kreis des Zuhauses braucht Platz
 */
const MAX = 20;
/**
 * Ausnahmen, gemessen über Seeds 1–900 (Seed → Schritte): Hier liegt die Wasserwelt gerade hinter dem Gang, aber ihr
 * Platz beginnt weiter draußen, weil sie neben dem Gang keinen fand (wie die 13 Seeds der Wüste, vom Vater dort
 * angenommen: „so lassen“); der Weg ist der Sandweg plus der Rest von der Mündung. In 9 davon (48, 125, 408, 539, 566,
 * 628, 705, 788, 837) liegt sie gerade dahinter, wo ohne sie die Grotte läge, und die Grotte rückt (Messung in W0). Dem
 * Vater vorgelegt (#235 W1). Jeder neue Fall und jede Änderung hier lässt den Test fehlschlagen
 */
const LONG_STRAIGHT: Readonly<Record<number, number>> = {
  3: 67,
  48: 158,
  125: 58,
  227: 74,
  402: 86,
  408: 158,
  414: 69,
  500: 76,
  526: 80,
  539: 61,
  566: 61,
  577: 62,
  579: 82,
  580: 82,
  628: 70,
  633: 63,
  705: 57,
  788: 40,
  831: 71,
  837: 46,
};
/**
 * Von der Mündung höchstens so viele Schritte ins Bett (die Mündung ist die erste Reihe der Fläche, `MOUTH`), gemessen 9
 * in allen 900 Seeds. Überall sonst ist der Weg vom Gang so lang wie der Sandweg bis zur Mündung plus dieser Rest: Der Sandweg folgt dem
 * Steg geradeaus und quer (`stegOf`), mehr Umweg gibt es nicht (gemessen: Reihen des Sandwegs + 4 bis + 10)
 */
const MOUTH_BED = 10;
const MOUTH = WASSER.centre[1] - WASSER.shape.ry + 1;

const OPEN: GateId[] = ['wasser'];
const key = ([x, y]: Point) => `${x},${y}`;

/** Schritte zu Fuß von `from` bis neben `goal` (der letzte Schritt hinein zählt mit; -1 ohne Weg) */
function stepsTo(step: (p: Point, q: Point) => boolean, from: Point, goal: Point, first = 0): number {
  const seen = new Map([[key(from), first]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    const d = seen.get(key(p))!;
    if (Math.abs(p[0] - goal[0]) + Math.abs(p[1] - goal[1]) === 1) return d + 1;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (seen.has(key(q)) || !step(p, q)) continue;
      seen.set(key(q), d + 1);
      if (seen.size < 120000) queue.push(q);
    }
  }
  return -1;
}

/**
 * Weg vom Ende des Gangs ins Bett und von der Mündung ins Bett, in der Wasserwelt allein (`kesselBuild`): Der erste
 * Schritt geht vom Ende des Gangs auf den Sandweg; gezählt wie in der Welt (eine Stufe hinauf, hinab immer). Dazu die Lage
 * (`side`), ob ihr Land eine frühere Welt berührt (`touches`) und die Reihen des Sandwegs bis zur Mündung
 */
function walkOf(seed: number) {
  const { map, bed, gang } = kesselBuild(seed, WASSER_PACK);
  const step = ([px, py]: Point, [qx, qy]: Point) => {
    const [a, b] = [map.get(key([px, py])), map.get(key([qx, qy]))];
    return standable(a) && standable(b) && b.h - a.h <= 1;
  };
  const place = kesselPlace(seed, WASSER_PACK) as ReturnType<typeof placeWasser>;
  return {
    touches: !!gang.aside?.touches,
    gate: stepsTo(step, gang.at(0, gang.end + 1), bed, 1),
    mouth: stepsTo(step, place.at(0, MOUTH), bed),
    side: place.side,
    rows: stegPlace(seed, 'wasser').length / (2 * gang.half + 1),
  };
}

/**
 * 16 und 2: gerade hinter dem Gang und daneben; 209, 745, 851, 660: die Fälle aus W0 (`Region.rescues`); dazu die
 * Ausnahmen (`LONG_STRAIGHT`), damit sie auch im schnellen Lauf stimmen
 */
const SEEDS = seedsFor(seedRange(1, 900), [
  ...SAMPLE_SEEDS,
  2,
  16,
  209,
  745,
  851,
  660,
  ...Object.keys(LONG_STRAIGHT).map(Number),
]);

describe('Weg vom Gang zum Bett am Pfahlhaus (W1, Konzept „Bett 8 bis 10 Schritte hinter dem Gang, höchstens 20“)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    expect(walkOf(16).side).toBe(0);
    expect(walkOf(2).side).not.toBe(0);
  });

  it('der Weg in der Wasserwelt allein ist derselbe wie in der ganzen Welt', () => {
    const bad: string[] = [];
    for (const seed of [...SAMPLE_SEEDS, 16, 2]) {
      const w = worldOf(seed, [WASSER_PACK]); // nur ihr Paket: Lage und Weg hängen nicht an den anderen
      const g = w.gates.get('wasser')!;
      const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const whole = stepsTo((p, q) => canStep(w, OPEN, ...p, ...q), end, w.homes.wasser.bed);
      const alone = walkOf(seed).gate;
      if (whole !== alone) bad.push(`Seed ${seed}: ${alone} statt ${whole} Schritte`);
    }
    expect(bad).toEqual([]);
  });

  it.each(seedChunks(SEEDS, 50))(
    `Seeds $label: gerade hinter dem Gang höchstens ${MAX} Schritte ins Bett (außer den gemessenen Ausnahmen), sonst der Sandweg plus höchstens ${MOUTH_BED}; kein Land einer früheren Welt`,
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const { touches, gate, mouth, side, rows } = walkOf(seed);
        const known = LONG_STRAIGHT[seed];
        const max = side ? rows + MOUTH_BED : (known ?? MAX);
        if (touches) bad.push(`Seed ${seed}: Land der Wasserwelt berührt eine frühere Welt`);
        if (gate < 0 || gate > max) bad.push(`Seed ${seed}: ${gate} Schritte (höchstens ${max})`);
        else if (known !== undefined && (side || gate !== known))
          bad.push(`Seed ${seed}: Ausnahme stimmt nicht mehr (${side ? 'neben dem Gang' : `${gate} statt ${known}`})`);
        if (mouth < 0 || mouth > MOUTH_BED) bad.push(`Seed ${seed}: von der Mündung ${mouth} Schritte ins Bett`);
      }
      expect(bad).toEqual([]);
    },
  );
});
