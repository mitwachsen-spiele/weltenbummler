// Platz des Schlittens vor dem Eistor (#197 H1, `clearSledLane`): frei und eben, Tor, Türme und Felsring bleiben
import { describe, expect, it } from 'vitest';
import type { Point } from '../../data/games/mitwachsen';
import { SLED_LANE, clearSledLane, type Place } from './mitwachsen-apron';
import type { Cell } from './mitwachsen-cell';
import { EIS_PACK, PACKS, worldOf } from './test-worlds';

const GRASS: Cell = { h: 1, ground: 'grass', deco: null, region: 'lichtung', solid: false };
const DEPTH = 20;
/** Tor nach +y, quer +x: Die Strecke liegt bei u > 0 (wie `trackAt`), dort reicht der Platz `side` weit */
const PLACE: Place = { id: 'eis', at: (u, t): Point => [u, t], depth: DEPTH };

describe('Platz des Schlittens vor dem Eistor (#197 H1)', () => {
  it('clearSledLane: Lichtung im Platz wird ebenes Gras; Tor, Türme, Felsring außerhalb der Bucht und alles daneben bleiben', () => {
    const map = new Map<string, Cell>();
    const put = (u: number, t: number, c: Partial<Cell>) => map.set(`${u},${t}`, { ...GRASS, ...c });
    for (let t = DEPTH - 12; t <= DEPTH; t++) for (let u = -10; u <= 10; u++) put(u, t, {});
    put(0, DEPTH - 1, { ground: 'water', h: 0 }); // Teich gleich hinter der Tür: weg
    put(2, DEPTH - 3, { deco: 'bush', solid: true }); // Busch: weg
    put(-4, DEPTH - 5, { h: 2 }); // Hügel: eben
    put(7, DEPTH - 2, { deco: 'flower' }); // Zierde auf der Seite der Strecke: weg
    put(-5, DEPTH - 2, { region: 'border', deco: 'rock', solid: true, h: 3 }); // Fels in der Bucht: weg
    put(-6, DEPTH - 2, { region: 'border', deco: 'rock', solid: true, h: 3 }); // Fels draußen: bleibt
    put(6, DEPTH - 4, { region: 'border', deco: 'rock', solid: true, h: 3 }); // Fels auf der Seite der Strecke, |u| > wide: bleibt
    put(1, DEPTH - 1, { gate: 'eis' }); // Tor: bleibt
    put(-1, DEPTH - 1, { part: { id: 'eis' } }); // Turm: bleibt
    put(3, DEPTH - 6, { region: 'wild', ground: 'snow' }); // nicht Lichtung, kein Fels: bleibt
    put(0, DEPTH - 10, { deco: 'bush', solid: true }); // eine Reihe hinter dem Platz: bleibt
    put(8, DEPTH - 3, { deco: 'bush', solid: true }); // neben dem Platz: bleibt
    put(-6, DEPTH - 3, { deco: 'bush', solid: true }); // neben dem Platz auf der anderen Seite: bleibt
    const before = new Map(map);
    clearSledLane(map, PLACE);
    const at = (u: number, t: number) => map.get(`${u},${t}`)!;
    for (let r = 1; r <= SLED_LANE.rows; r++)
      for (let u = -SLED_LANE.wide; u <= SLED_LANE.side; u++) {
        const was = before.get(`${u},${DEPTH - r}`)!;
        const keep = was.gate || was.part || (was.region !== 'lichtung' && !(was.deco === 'rock' && Math.abs(u) <= 5));
        if (keep) expect(at(u, DEPTH - r), `${u},${DEPTH - r}`).toBe(was);
        else expect(at(u, DEPTH - r), `${u},${DEPTH - r}`).toEqual(GRASS);
      }
    for (const [u, t] of [
      [-6, DEPTH - 2],
      [6, DEPTH - 4],
      [0, DEPTH - 10],
      [8, DEPTH - 3],
      [-6, DEPTH - 3],
    ] as const)
      expect(at(u, t), `${u},${t}`).toBe(before.get(`${u},${t}`));
    // nichts außerhalb des Platzes ändert sich
    const changed = [...map.keys()].filter((k) => map.get(k) !== before.get(k));
    for (const k of changed) {
      const [u, t] = k.split(',').map(Number) as [number, number];
      expect(t, k).toBeGreaterThanOrEqual(DEPTH - SLED_LANE.rows);
      expect(t, k).toBeLessThan(DEPTH);
      expect(u, k).toBeGreaterThanOrEqual(-SLED_LANE.wide);
      expect(u, k).toBeLessThanOrEqual(SLED_LANE.side);
    }
  });

  it('auf der anderen Seite der Strecke spiegelt sich der Platz (side zur Strecke hin)', () => {
    const map = new Map<string, Cell>();
    const flipped: Place = { id: 'eis', at: (u, t): Point => [-u, t], depth: DEPTH };
    for (let t = DEPTH - 12; t <= DEPTH; t++) for (let x = -10; x <= 10; x++) map.set(`${x},${t}`, { ...GRASS, h: 2 });
    clearSledLane(map, flipped);
    // gespiegelt liegt die Strecke bei u < 0: dort `side`, gegenüber `wide`
    expect(map.get(`${SLED_LANE.side},${DEPTH - 1}`)!.h).toBe(1);
    expect(map.get(`${-SLED_LANE.wide},${DEPTH - 1}`)!.h).toBe(1);
    expect(map.get(`${-SLED_LANE.wide - 1},${DEPTH - 1}`)!.h).toBe(2);
  });

  it.each([1, 7, 42])('Seed %i: die Lichtung um das Eistor ist mit und ohne Paket der Eis-Welt dieselbe', (seed) => {
    const bare = worldOf(
      seed,
      PACKS.filter((p) => p !== EIS_PACK),
    );
    const full = worldOf(seed, [EIS_PACK]);
    const g = full.gates.get('eis')!;
    const diff: string[] = [];
    for (let dy = -14; dy <= 14; dy++)
      for (let dx = -14; dx <= 14; dx++) {
        const [x, y] = [g.mid[0] + dx, g.mid[1] + dy];
        const [a, b] = [bare.cell(x, y), full.cell(x, y)];
        if (a.region !== 'lichtung' && b.region !== 'lichtung') continue;
        const pick = (c: Cell) => JSON.stringify([c.h, c.ground, c.deco ?? null, c.region, !!c.solid]);
        if (pick(a) !== pick(b)) diff.push(`${dx},${dy}`);
      }
    expect(diff).toEqual([]);
  });
});
