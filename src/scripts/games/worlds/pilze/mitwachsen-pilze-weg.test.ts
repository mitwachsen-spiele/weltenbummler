// Weg vom Ende des Gangs zum Pilzbett (#298 PZ1, Plan docs/games/pilzwelt.md), zu Fuß gezählt: vom Ende des Gangs über
// den Erdpfad (gerade oder mit Ecke, wenn der Pilzwald neben seinem Gang liegt) bis neben das Bett am Vorplatz. Im tiefen
// Lauf über alle Seeds 1–900, sonst über die üblichen Seeds. Damit 900 Seeds in die Frist passen, baut der Test nur den
// Pilzwald samt Erdpfad (`kesselBuild`); dass das derselbe Weg ist wie in der ganzen Welt, prüft er an den üblichen
// Seeds. Konzept (Teil B, „Bett“): „8 bis 12 Schritte gerade hinter dem Gang. Die Regel ‚höchstens 20 Schritte gerade
// hinter dem Gang, daneben länger, weil das Fahrzeug fährt‘ gilt wie in Wald und Wüste“; wie bei Wüste und Wasserwelt
// gelten die 20 nur gerade hinter dem Gang, wo sein Platz gleich dort beginnt; liegt er weiter draußen, ist der Weg so
// lang wie der Erdpfad plus der Rest von der Mündung (`LONG_STRAIGHT`, gemessen). Dazu prüft der Test über alle Seeds,
// dass das Land des Pilzwalds nirgends eine frühere Welt berührt (`Aside.touches`), außer in den vier Fällen ohne Platz
// aus PZ0 (`NO_ROOM`, offen, Messung in PZ1).
// Muster: worlds/wasser/mitwachsen-wasser-weg.test.ts (#235 W1).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { DIRS } from '../../../../lib/games/front';
import { standable } from '../../mitwachsen-reach';
import { canStep, kesselBuild, kesselPlace, stegPlace } from '../../mitwachsen-world';
import { PILZE_PACK, SAMPLE_SEEDS, seedChunks, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placePilze } from './mitwachsen-pilze';

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));

/**
 * Höchstens so viele Schritte vom Ende des Gangs ins Bett, wo der Pilzwald gerade hinter seinem Gang liegt (Konzept:
 * Ziel 8 bis 12, Grenze 20). Gemessen über Seeds 1–900: 17 bis 20 in 57 Seeds, außer in `LONG_STRAIGHT`; 8 bis 12 geht
 * nicht, der Boden beginnt 5 Reihen hinter dem Rand des Raums (`aside` 5), und vom Ende des Gangs bis dorthin sind es
 * gerade dahinter 6 bis 9 Reihen Erdpfad
 */
const MAX = 20;
/**
 * Ausnahmen, gemessen über Seeds 1–900 (Seed → Schritte): Hier liegt der Pilzwald gerade hinter dem Gang, aber sein
 * Platz beginnt weiter draußen, weil er neben dem Gang keinen fand (wie die Ausnahmen der Wüste und der Wasserwelt, vom
 * Vater dort angenommen); der Weg ist der Erdpfad plus der Rest von der Mündung. In Seed 9 ist es ein Schritt über der
 * Grenze (10 Reihen Erdpfad). In 9, 11, 29, 114, 133, 230, 336, 354, 407, 795 und 805 liegt er gerade dahinter, wo
 * ohne ihn die Grotte läge, und die Grotte rückt (Messung in PZ0). Dem Vater vorgelegt (#298 PZ1). Jeder neue Fall und
 * jede Änderung hier lässt den Test fehlschlagen
 */
const LONG_STRAIGHT: Readonly<Record<number, number>> = {
  9: 21,
  11: 146,
  19: 63,
  29: 62,
  60: 65,
  77: 72,
  114: 31,
  133: 59,
  230: 140,
  336: 63,
  354: 153,
  375: 63,
  407: 63,
  432: 78,
  572: 72,
  692: 76,
  795: 65,
  805: 59,
  812: 68,
  839: 66,
};
/**
 * Die Fälle ohne Platz aus PZ0 (Seed → Schritte, docs/games/pilzwelt.md „Fälle ohne Platz“): Der Pilzwald liegt gerade
 * hinter dem Gang weit draußen, sein Land berührt eine frühere Welt (`Aside.touches`). In PZ1 nachgemessen: Neben dem
 * Gang führt kein Weg mit einer Ecke ins Freie, ohne die Eis-Welt oder die Hülle der Wasserwelt zu kreuzen (die Lücke
 * zwischen beiden ist schmaler als ein Weg samt Rand). Seit PZ15 bleibt das Pilztor dort zu
 * (`Region.staysShut`, Möglichkeit 1 aus PZ1, mitwachsen-pilz-live.test.ts)
 */
const NO_ROOM: Readonly<Record<number, number>> = { 592: 181, 672: 164, 700: 165, 706: 183 };
/**
 * Von der Mündung höchstens so viele Schritte ins Bett (die Mündung ist die erste Reihe der Fläche, `MOUTH`), gemessen
 * 10 in allen 900 Seeds. Neben dem Gang ist der Weg vom Gang so lang wie der Erdpfad bis zur Mündung plus dieser Rest
 * und der erste Schritt auf den Erdpfad: Der Erdpfad folgt dem Steg geradeaus und quer (`stegOf`), mehr Umweg gibt es
 * nicht (gemessen: Reihen des Erdpfads + 1 bis + 11)
 */
const MOUTH_BED = 10;
const MOUTH = PILZE.centre[1] - PILZE.shape.ry + 1;

const OPEN: GateId[] = ['pilze'];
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
 * Weg vom Ende des Gangs ins Bett und von der Mündung ins Bett, im Pilzwald allein (`kesselBuild`): Der erste Schritt
 * geht vom Ende des Gangs auf den Erdpfad; gezählt wie in der Welt (eine Stufe hinauf, hinab immer). Dazu die Lage
 * (`side`), ob sein Land eine frühere Welt berührt (`touches`) und die Reihen des Erdpfads bis zur Mündung
 */
function walkOf(seed: number) {
  const { map, bed, gang } = kesselBuild(seed, PILZE_PACK);
  const step = ([px, py]: Point, [qx, qy]: Point) => {
    const [a, b] = [map.get(key([px, py])), map.get(key([qx, qy]))];
    return standable(a) && standable(b) && b.h - a.h <= 1;
  };
  const place = kesselPlace(seed, PILZE_PACK) as ReturnType<typeof placePilze>;
  return {
    touches: !!gang.aside?.touches,
    gate: stepsTo(step, gang.at(0, gang.end + 1), bed, 1),
    mouth: stepsTo(step, place.at(0, MOUTH), bed),
    side: place.side,
    rows: stegPlace(seed, 'pilze').length / (2 * gang.half + 1),
  };
}

/**
 * 2 und 1: gerade hinter dem Gang und daneben; dazu die Ausnahmen (`LONG_STRAIGHT`, `NO_ROOM`), damit sie auch im
 * schnellen Lauf stimmen
 */
const SEEDS = seedsFor(seedRange(1, 900), [
  ...SAMPLE_SEEDS,
  2,
  ...Object.keys(LONG_STRAIGHT).map(Number),
  ...Object.keys(NO_ROOM).map(Number),
]);

describe('Weg vom Gang zum Pilzbett (PZ1, Konzept „Bett 8 bis 12 Schritte hinter dem Gang, höchstens 20“)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    expect(walkOf(2).side).toBe(0);
    expect(walkOf(1).side).not.toBe(0);
  });

  it('der Weg im Pilzwald allein ist derselbe wie in der ganzen Welt', () => {
    const bad: string[] = [];
    for (const seed of [...SAMPLE_SEEDS, 2]) {
      const w = worldOf(seed, [PILZE_PACK]); // nur sein Paket: Lage und Weg hängen nicht an den anderen
      const g = w.gates.get('pilze')!;
      const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const whole = stepsTo((p, q) => canStep(w, OPEN, ...p, ...q), end, w.homes.pilze.bed);
      const alone = walkOf(seed).gate;
      if (whole !== alone) bad.push(`Seed ${seed}: ${alone} statt ${whole} Schritte`);
    }
    expect(bad).toEqual([]);
  });

  it.each(seedChunks(SEEDS, 50))(
    `Seeds $label: gerade hinter dem Gang höchstens ${MAX} Schritte ins Bett (außer den gemessenen Ausnahmen), sonst der Erdpfad plus höchstens ${MOUTH_BED + 1}; kein Land einer früheren Welt (außer den Fällen ohne Platz)`,
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const { touches, gate, mouth, side, rows } = walkOf(seed);
        const known = LONG_STRAIGHT[seed] ?? NO_ROOM[seed];
        const max = side ? rows + MOUTH_BED + 1 : (known ?? MAX);
        if (touches !== seed in NO_ROOM) bad.push(`Seed ${seed}: berührt eine frühere Welt: ${touches}`);
        if (gate < 0 || gate > max) bad.push(`Seed ${seed}: ${gate} Schritte (höchstens ${max})`);
        else if (known !== undefined && (side || gate !== known))
          bad.push(`Seed ${seed}: Ausnahme stimmt nicht mehr (${side ? 'neben dem Gang' : `${gate} statt ${known}`})`);
        if (mouth < 0 || mouth > MOUTH_BED) bad.push(`Seed ${seed}: von der Mündung ${mouth} Schritte ins Bett`);
      }
      expect(bad).toEqual([]);
    },
  );
});
