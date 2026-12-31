// Die Stelle weit weg für die Geheimorte (#255 K0): sechs Plätze in der Reihe der Tür-Kette, fest in jedem Seed; seit
// #255 X7a eine vierte Spalte nach Osten mit dem Platz des Lichternetzes und einem freien achten. Dass keine Welt ihr nahe
// kommt, prüft src/scripts/games/mitwachsen-abstand-ferne.test.ts. Plan: docs/games/geheimorte.md,
// docs/games/lichternetz.md
import { describe, expect, it } from 'vitest';
import { GATES, REGIONS, gateOfRegion, type GateId } from './mitwachsen';
import {
  FAR_GAP,
  FAR_IDS,
  FAR_SIZE,
  FAR_SLOTS,
  FERNE,
  GEHEIMORT_IDS,
  areaOf,
  ferneGap,
  inFerne,
  type FarRect,
} from './mitwachsen-geheimorte';
const gapOf = (a: FarRect, b: FarRect) => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1) - 1; // Felder zwischen zwei Rechtecken

describe('Plätze an der Stelle weit weg', () => {
  it('sieben Plätze in der Reihe der Tür-Kette: Garten oben, Riff, Eisgrotte, Glutküche, Wolkenschloss, Biberbau, Lichternetz', () => {
    expect(GEHEIMORT_IDS).toEqual([
      'garten',
      'riff',
      'eisgrotte',
      'glutkueche',
      'wolkenschloss',
      'biberbau',
      'lichternetz', // #255 X7b: der achte und letzte Ort der Kette (vorher nur in `FAR_IDS`)
    ]);
    expect(GEHEIMORT_IDS.map((id) => FAR_SLOTS[id].name)).toEqual([
      'Garten oben',
      'Riff',
      'Eisgrotte',
      'Glutküche',
      'Wolkenschloss',
      'Biberbau',
      'Lichternetz',
    ]);
    expect(GEHEIMORT_IDS.map((id) => FAR_SLOTS[id].host)).toEqual([
      'hoehle',
      'wasser',
      'eis',
      'lava',
      'wolken',
      'wald',
      'pilze',
    ]);
    const gates: readonly GateId[] = GATES.map((g) => g.id);
    for (const id of FAR_IDS) expect(gates).toContain(FAR_SLOTS[id].host); // je Ort eine Welt mit Tor (das Lichternetz: Pilztor)
  });

  it('die Stelle ist die gemessene (x 1000 bis 1509, y −110 bis 109); jeder Platz 120 × 100, ganz darin', () => {
    expect(FERNE).toEqual({ x0: 1000, y0: -110, x1: 1509, y1: 109 }); // #255 X7a: x1 1509 (vorher 1379), eine Spalte nach Osten
    for (const id of FAR_IDS) {
      const a = FAR_SLOTS[id].area;
      expect([a.x1 - a.x0 + 1, a.y1 - a.y0 + 1]).toEqual([FAR_SIZE.w, FAR_SIZE.h]);
      expect([inFerne(a.x0, a.y0), inFerne(a.x1, a.y1)]).toEqual([true, true]);
    }
    expect([inFerne(999, 0), inFerne(1510, 0), inFerne(1200, -111), inFerne(1200, 110)]).toEqual([
      false,
      false, // #255 X7a: 1510 (vorher 1380), das erste Feld östlich der Stelle
      false,
      false,
    ]);
    expect(inFerne(1380, 0)).toBe(true); // #255 X7a: zwischen der dritten und der neuen vierten Spalte
    expect([ferneGap(1000, 0), ferneGap(900, 0), ferneGap(1200, 300), ferneGap(0, 0)]).toEqual([0, 100, 191, 1000]);
  });

  it(`je zwei Plätze mindestens ${FAR_GAP} Felder auseinander, keiner überlappt, auch nicht der freie achte`, () => {
    const areas = [...FAR_IDS.map((id) => [id, FAR_SLOTS[id].area] as const), ['frei', areaOf(7)] as const];
    for (const [i, [a, ra]] of areas.entries())
      for (const [b, rb] of areas.slice(i + 1)) expect(gapOf(ra, rb), `${a} und ${b}`).toBeGreaterThanOrEqual(FAR_GAP);
    const free = areaOf(7);
    expect([inFerne(free.x0, free.y0), inFerne(free.x1, free.y1)]).toEqual([true, true]);
  });

  it('#255 X7a: die sechs Plätze von K0 liegen, wo sie lagen; das Lichternetz in der neuen Spalte oben, der achte darunter frei', () => {
    // gemessen in K0 und seitdem unverändert (docs/games/geheimorte.md, Tabelle der Plätze); nach Westen rückt nichts
    expect(GEHEIMORT_IDS.map((id) => [FAR_SLOTS[id].area.x0, FAR_SLOTS[id].area.y0])).toEqual([
      [1000, -105],
      [1130, -105],
      [1260, -105],
      [1000, 5],
      [1130, 5],
      [1260, 5],
      [1390, -105], // #255 X7b: das Lichternetz in der Tür-Kette, sein Platz aus X7a
    ]);
    expect(FAR_IDS).toEqual(GEHEIMORT_IDS); // #255 X7b: alle Plätze sind Orte der Kette (vorher `[...GEHEIMORT_IDS, 'lichternetz']`)
    expect(FAR_SLOTS.lichternetz).toEqual({
      host: 'pilze',
      name: 'Lichternetz',
      area: { x0: 1390, y0: -105, x1: 1509, y1: -6 },
    });
    expect(areaOf(7)).toEqual({ x0: 1390, y0: 5, x1: 1509, y1: 104 });
    expect(FERNE.x1).toBe(FAR_SLOTS.lichternetz.area.x1); // die Stelle endet mit der neuen Spalte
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
