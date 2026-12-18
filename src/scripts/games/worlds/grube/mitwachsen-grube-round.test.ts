// Das Gleis der Grubenbahn ist rund (#197 H3, Wunsch des Vaters aus #188 F1: etwa 3 Felder, in engen Gängen begründet
// weniger, nie unter 2): Die Stufen der gewellten Wand sind Schrägen, jede Ecke ein Bogen (`slantLine`), die Grotte hält
// um den geplanten Bogen Platz (worlds/hoehle/mitwachsen-lane.ts), der Glitzergang ist dort breiter, wo das Gleis
// abbiegt. Gemessen über Seeds 1–900 mit Grotte und Grubenbahn (alle 900 mit Gleis): ab 2,37 (Seed 213), Median 2,85,
// unter 2,5 nur 4 von 900; vorher ab 0,78 und in fast jedem Seed unter 1. Über `wideSeeds` ab 2,52. Hier in jedem Lauf
// die engsten gemessenen Seeds mit den Beispiel- und Regressions-Seeds, im tiefen Lauf dazu die Seeds 1–60; je Welt
// auch, dass das Gleis rund aus Schrägen und Bögen liegt (`lastLoop`, nie der alte Weg mit engen Ecken). Die ganze
// Spanne prüft der Plan in mitwachsen-lane.test.ts (ohne Welt), dass um den geplanten Bogen frei und eben Platz bleibt
// (`room`), die Grotte in mitwachsen-grotte.test.ts; mit allen Paketen der Guard mitwachsen-bogen-guard.test.ts. Alle 900
// Welten hier kosteten im tiefen Lauf etwa 4 min in einem Teil (`DEEP_CUTS` in vitest.config.ts)
// Spezifikation: docs/specs/mitwachsen.md („Die Grubenbahn Funkel“, Gleis im Bogen)

import { describe, expect, it } from 'vitest';
import { ROUND_NARROW, bendFor, tightest } from '../../../../lib/games/bend';
import { createWorld } from '../../mitwachsen-world';
import { DUG, GRUBE_PACK, HOEHLE_PACK, seedChunks, seedRange, seedsFor } from '../../test-worlds';
import { funkelRoute, lastLoop } from './mitwachsen-funkel';
import { gangOf } from './mitwachsen-gang';

/**
 * So eng (Halbmesser, Felder) darf das Gleis höchstens werden: das Gemessene über Seeds 1–900 (2,37 in Seed 213) − 10 %,
 * damit es nicht wieder enger wird; der Guard (`NARROW.grube`) ließe allein bis `ROUND_NARROW` 2 zu
 */
const MIN_RADIUS = 2.13;
/** Die engsten gemessenen Seeds über 1–900: 2,37 bis 2,48 */
const TIGHTEST = [213, 892, 887, 313];
const EXAMPLES = [1, 7, 42, 2026, 123456, ...TIGHTEST];
const SEEDS = seedsFor([...seedRange(1, 60), ...EXAMPLES], EXAMPLES);

describe('Gleis der Grubenbahn rund (#197 H3)', () => {
  it('die Schranke hält es nicht enger: `MIN_RADIUS` liegt zwischen `ROUND_NARROW` und 3', () => {
    expect(MIN_RADIUS).toBeGreaterThan(ROUND_NARROW);
    expect(MIN_RADIUS).toBeLessThan(3);
  });

  it.each(seedChunks(SEEDS, 15))(
    'Seeds $label: rund gelegt, kein Bogen enger als MIN_RADIUS, je Ende genau ein Klingeltor, gerade durch seine Mitte',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        // ohne Ablage (`worldOf`): Jede Welt nur hier
        const w = createWorld(seed, [HOEHLE_PACK, GRUBE_PACK], DUG);
        if (!(lastLoop.seed === seed && lastLoop.how === 'slant'))
          bad.push(`Seed ${seed}: nicht rund gelegt (${lastLoop.seed === seed ? lastLoop.how : 'kein Gleis'})`);
        const r = funkelRoute(w, { packs: DUG });
        const b = r && bendFor(r);
        if (!r || !b) {
          bad.push(`Seed ${seed}: keine Strecke`);
          continue;
        }
        const least = tightest(b.curve);
        if (least < MIN_RADIUS) bad.push(`Seed ${seed}: Bogen ${least.toFixed(2)}`);
        const g = gangOf(w, r);
        const per = (end: 'in' | 'out') => g?.bodies.filter((x) => x.end === end).length ?? 0;
        if (per('in') !== 1 || per('out') !== 1) bad.push(`Seed ${seed}: Tore ${per('in')} und ${per('out')}`);
        // die Tore: Die Mittellinie läuft genau durch ihre Mitten (gerade durch die Schranke, die Felder davor und danach
        // liegen fest, `pinned` in mitwachsen-funkel.ts)
        for (const i of g ? [g.gates.in, g.gates.out] : []) {
          const p = r.path[i]!;
          const spots = w.cell(...p).lane?.spots ?? [];
          if (!spots.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 0.07))
            bad.push(`Seed ${seed}: Gleis nicht durch die Mitte von ${p.join(',')}`);
        }
      }
      expect(bad).toEqual([]);
    },
  );
});
