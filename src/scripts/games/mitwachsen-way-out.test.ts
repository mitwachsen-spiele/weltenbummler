// Der Weg aus einer Welt hinter einem Tor hinaus (mitwachsen-way-out.ts, #96 Aufgabe 14): Felder am Tor, Seite neben
// der Platte, Wegpunkte je Bett; Glitzi und der Glutballon des Ereignisses fliegen ihn beide.
import { describe, expect, it } from 'vitest';
import { BESIDE, plateRow } from './mitwachsen-bay';
import { createWorld, type World } from './mitwachsen-world';
import { BAHN_PACK, BUILT, EIS_PACK, HOEHLE_PACK, WOLKEN_PACK } from './test-worlds';
import { OUT, add, gateAt, perp, sideOf, wayOut } from './mitwachsen-way-out';

const w = createWorld(1, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);

describe('Weg hinaus', () => {
  it('Felder am Tor: Reihe `t` zum Gang hin, quer `u` wie die Reihe der Torplatte', () => {
    const g = { mid: [10, 20] as const, out: [0, -1] as const };
    expect(add([1, 2], [0, -1], 3)).toEqual([1, -1]);
    expect(perp(g)).toEqual([1, 0]);
    expect(gateAt(g, 0, 0)).toEqual([10, 20]);
    expect(gateAt(g, 2, 1)).toEqual([11, 18]);
    expect(gateAt(g, -2, 0)).toEqual(plateRow(g, 0));
  });

  it('auf der Lichtung leer; aus Gletschertal, Grotte und Wolkenwelt durch die Tür neben der Platte hinaus', () => {
    expect(wayOut(w, 'lichtung')).toEqual([]);
    for (const bett of ['eis', 'hoehle', 'wolken'] as const) {
      const g = w.gates.get(bett)!;
      const side = sideOf(w, g) ?? BESIDE;
      const way = wayOut(w, bett)!;
      expect(way.at(-1), bett).toEqual(add(plateRow(g, side), g.out, -OUT));
      expect(way, bett).toContainEqual(gateAt(g, 0, side));
      expect(way.length, bett).toBe(bett === 'hoehle' ? 3 : 4); // aus der Grotte gleich zur Tür
      expect(way.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
    }
  });

  it('ohne das Tor der Gegend in der Welt: kein Weg', () => {
    const none = { ...w, gates: new Map() } as World;
    expect(wayOut(none, 'eis')).toBeNull();
  });
});
