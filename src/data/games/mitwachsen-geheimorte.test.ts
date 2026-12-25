// Die Stelle weit weg für die Geheimorte (#255 K0): sechs Plätze in der Reihe der Tür-Kette, fest in jedem Seed. Dass
// keine Welt ihr nahe kommt, prüft src/scripts/games/mitwachsen-abstand-ferne.test.ts. Plan: docs/games/geheimorte.md
import { describe, expect, it } from 'vitest';
import { GATES, REGIONS, gateOfRegion, type GateId } from './mitwachsen';
import {
  FAR_GAP,
  FAR_SIZE,
  FAR_SLOTS,
  FERNE,
  GEHEIMORT_IDS,
  ferneGap,
  inFerne,
  type FarRect,
} from './mitwachsen-geheimorte';
const gapOf = (a: FarRect, b: FarRect) => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1) - 1; // Felder zwischen zwei Rechtecken

describe('Plätze an der Stelle weit weg', () => {
  it('sechs Plätze in der Reihe der Tür-Kette: Garten oben, Riff, Eisgrotte, Glutküche, Wolkenschloss, Biberbau', () => {
    expect(GEHEIMORT_IDS).toEqual(['garten', 'riff', 'eisgrotte', 'glutkueche', 'wolkenschloss', 'biberbau']);
    expect(GEHEIMORT_IDS.map((id) => FAR_SLOTS[id].name)).toEqual([
      'Garten oben',
      'Riff',
      'Eisgrotte',
      'Glutküche',
      'Wolkenschloss',
      'Biberbau',
    ]);
    expect(GEHEIMORT_IDS.map((id) => FAR_SLOTS[id].host)).toEqual([
      'hoehle',
      'wasser',
      'eis',
      'lava',
      'wolken',
      'wald',
    ]);
    const gates: readonly GateId[] = GATES.map((g) => g.id);
    for (const id of GEHEIMORT_IDS) expect(gates).toContain(FAR_SLOTS[id].host); // je Ort eine Welt mit Tor
  });

  it('die Stelle ist die gemessene (x 1000 bis 1379, y −110 bis 109); jeder Platz 120 × 100, ganz darin', () => {
    expect(FERNE).toEqual({ x0: 1000, y0: -110, x1: 1379, y1: 109 });
    for (const id of GEHEIMORT_IDS) {
      const a = FAR_SLOTS[id].area;
      expect([a.x1 - a.x0 + 1, a.y1 - a.y0 + 1]).toEqual([FAR_SIZE.w, FAR_SIZE.h]);
      expect([inFerne(a.x0, a.y0), inFerne(a.x1, a.y1)]).toEqual([true, true]);
    }
    expect([inFerne(999, 0), inFerne(1380, 0), inFerne(1200, -111), inFerne(1200, 110)]).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect([ferneGap(1000, 0), ferneGap(900, 0), ferneGap(1200, 300), ferneGap(0, 0)]).toEqual([0, 100, 191, 1000]);
  });

  it(`je zwei Plätze mindestens ${FAR_GAP} Felder auseinander, keiner überlappt`, () => {
    for (const [i, a] of GEHEIMORT_IDS.entries())
      for (const b of GEHEIMORT_IDS.slice(i + 1))
        expect(gapOf(FAR_SLOTS[a].area, FAR_SLOTS[b].area), `${a} und ${b}`).toBeGreaterThanOrEqual(FAR_GAP);
  });

  it('ein Geheimort in den Gegenden ist immer eine Gegend in einer Gegend ohne Tor und Platz, je Platz höchstens einer', () => {
    const far = REGIONS.filter((r) => r.far);
    for (const r of far) {
      expect(r.within && r.inside, r.id).toBeTruthy();
      expect([r.behind, r.room, r.aside, r.live], r.id).toEqual([undefined, undefined, undefined, undefined]);
      expect(gateOfRegion(r.id), r.id).toBe(FAR_SLOTS[r.far!].host); // die Tür in der Welt seines Platzes
    }
    expect(new Set(far.map((r) => r.far)).size).toBe(far.length);
  });
});
