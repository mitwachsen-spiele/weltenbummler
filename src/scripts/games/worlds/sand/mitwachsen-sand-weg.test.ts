// Weg vom Ende des Gangs zum Zeltbett der Wüste (#217, Aufgabe 2, Plan docs/games/wuestenwelt.md), zu Fuß gezählt: vom
// Ende des Gangs über die Sandspur (gerade oder mit Ecke, wenn die Wüste neben ihrem Gang liegt) bis neben das Bett. Im
// tiefen Lauf über alle Seeds 1–900, sonst über die üblichen Seeds. Damit 900 Seeds in die Frist passen, baut der Test
// nur die Wüste samt Sandspur (`kesselBuild`); dass das derselbe Weg ist wie in der ganzen Welt, prüft er an den
// üblichen Seeds. Entschieden vom Vater am 20.12.2026 (#217, Entscheidung zu Aufgabe 0): „Bett höchstens 20 Schritte
// hinter dem Gang“ gilt nur, wo die Wüste gerade hinter ihrem Gang liegt; daneben ist der längere Weg angenommen (der
// Sandsegler fährt, Aufgaben 9 und 10). Wie beim Wald (mitwachsen-wald-weg.test.ts). In 13 Seeds liegt die Wüste gerade
// hinter dem Gang und hält die 20 Schritte nicht (`LONG_STRAIGHT`, gemessen; vom Vater am 21.12.2026 angenommen: „so
// lassen“). Dazu prüft der Test über
// alle Seeds, dass das Land der Wüste nirgends eine frühere Welt berührt (`Aside.touches`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { DIRS } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import { canStep, kesselBuild, kesselPlace, stegPlace } from '../../mitwachsen-world';
import { SAMPLE_SEEDS, SAND_PACK, seedChunks, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placeSand } from './mitwachsen-sand';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/**
 * Höchstens so viele Schritte vom Ende des Gangs ins Zeltbett, wo die Wüste gerade hinter ihrem Gang liegt (Entscheidung
 * des Vaters). Gemessen über Seeds 1–900: 17 bis 20, außer in `LONG_STRAIGHT`
 */
const MAX = 20;
/**
 * Ausnahmen, gemessen (Seed → Schritte): Hier liegt die Wüste gerade hinter dem Gang, aber ihr Platz beginnt weiter
 * draußen (6 bis 66 Reihen), weil sie neben dem Gang keinen fand; der Weg ist länger als `MAX`. Entschieden vom Vater am
 * 21.12.2026 (#217, docs/games/wuestenwelt.md): „so lassen“, der längere Weg ist angenommen wie neben dem Gang (der
 * Sandsegler fährt). Weiter suchen hilft nicht: Bis 400 Felder Steg fanden 7 der 13 auch dann keine Lage daneben (je 50
 * bis 86 s Suche), die anderen 6 nur um 1 Feld quer (gleich lang). Jeder neue Fall und jede Änderung hier lässt den Test
 * fehlschlagen
 */
const LONG_STRAIGHT: Readonly<Record<number, number>> = {
  741: 23,
  255: 43,
  558: 44,
  449: 46,
  28: 57,
  383: 60,
  702: 63,
  537: 64,
  718: 64,
  665: 65,
  220: 76,
  162: 78,
  730: 81,
};
/**
 * Von der Mündung höchstens so viele Schritte ins Bett (die Mündung ist die erste Reihe der Fläche, `MOUTH`), gemessen 9.
 * Überall sonst ist der Weg vom Gang so lang wie die Sandspur bis zur Mündung plus dieser Rest: Die Sandspur folgt dem
 * Steg geradeaus und quer (`stegOf`), mehr Umweg gibt es nicht (gemessen über 900 Seeds: Reihen der Spur + 4 bis + 10)
 */
const MOUTH_BED = 10;
const MOUTH = SAND.centre[1] - SAND.shape.ry + 1;

const OPEN: GateId[] = ['sand'];
const key = ([x, y]: Point) => `${x},${y}`;
const stand = (c: Cell | undefined) => !!c && !c.solid && !c.gate && c.ground !== 'water';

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
 * Weg vom Ende des Gangs ins Bett und von der Mündung ins Bett, in der Wüste allein (`kesselBuild`): Der erste Schritt
 * geht vom Ende des Gangs auf die Sandspur; gezählt wie in der Welt (eine Stufe hinauf, hinab immer). Dazu die Lage
 * (`side`), ob ihr Land eine frühere Welt berührt (`touches`) und die Reihen der Sandspur bis zur Mündung
 */
function walkOf(seed: number) {
  const { map, bed, gang } = kesselBuild(seed, SAND_PACK);
  const step = ([px, py]: Point, [qx, qy]: Point) => {
    const [a, b] = [map.get(key([px, py])), map.get(key([qx, qy]))];
    return stand(a) && stand(b) && b!.h - a!.h <= 1;
  };
  const place = kesselPlace(seed, SAND_PACK) as ReturnType<typeof placeSand>;
  return {
    touches: !!gang.aside?.touches,
    gate: stepsTo(step, gang.at(0, gang.end + 1), bed, 1),
    mouth: stepsTo(step, place.at(0, MOUTH), bed),
    side: place.side,
    rows: stegPlace(seed, 'sand').length / (2 * gang.half + 1),
  };
}

/**
 * 2: neben dem Gang; 1 und 4: gerade dahinter; 140: neben dem Gang mit schmalem Steg (Fall ohne Platz aus Aufgabe 0);
 * dazu die Ausnahmen (`LONG_STRAIGHT`), damit sie auch im schnellen Lauf stimmen
 */
const SEEDS = seedsFor(seedRange(1, 900), [...SAMPLE_SEEDS, 4, 140, ...Object.keys(LONG_STRAIGHT).map(Number)]);

describe('Weg vom Gang zum Zeltbett (Aufgabe 2, Entwurf B „Nach 15 bis 20 Schritten ist Jonas in der Oase“)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    expect(walkOf(1).side).toBe(0);
    expect(walkOf(2).side).not.toBe(0);
  });

  it('der Weg in der Wüste allein ist derselbe wie in der ganzen Welt', () => {
    const bad: string[] = [];
    for (const seed of [...SAMPLE_SEEDS, 4, 2]) {
      const w = worldOf(seed, [SAND_PACK]); // nur ihr Paket: Lage und Weg hängen nicht an den anderen
      const g = w.gates.get('sand')!;
      const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const whole = stepsTo((p, q) => canStep(w, OPEN, ...p, ...q), end, w.homes.sand.bed);
      const alone = walkOf(seed).gate;
      if (whole !== alone) bad.push(`Seed ${seed}: ${alone} statt ${whole} Schritte`);
    }
    expect(bad).toEqual([]);
  });

  it.each(seedChunks(SEEDS, 50))(
    `Seeds $label: gerade hinter dem Gang höchstens ${MAX} Schritte ins Bett (außer den gemessenen Ausnahmen), sonst die Sandspur plus höchstens ${MOUTH_BED}; kein Land einer früheren Welt`,
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const { touches, gate, mouth, side, rows } = walkOf(seed);
        const known = LONG_STRAIGHT[seed];
        const max = side ? rows + MOUTH_BED : (known ?? MAX);
        if (touches) bad.push(`Seed ${seed}: Land der Wüste berührt eine frühere Welt`);
        if (gate < 0 || gate > max) bad.push(`Seed ${seed}: ${gate} Schritte (höchstens ${max})`);
        else if (known !== undefined && (side || gate !== known))
          bad.push(`Seed ${seed}: Ausnahme stimmt nicht mehr (${side ? 'neben dem Gang' : `${gate} statt ${known}`})`);
        if (mouth < 0 || mouth > MOUTH_BED) bad.push(`Seed ${seed}: von der Mündung ${mouth} Schritte ins Bett`);
      }
      expect(bad).toEqual([]);
    },
  );
});
