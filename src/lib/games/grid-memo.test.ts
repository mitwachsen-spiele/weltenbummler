import { describe, expect, it } from 'vitest';
import { boxOf, treeFrom, type Grid, type Square } from './bend';
import { CELL_REACH, cellId, rememberGrid } from './grid-memo';

/** Ein Feld mit Mauer bei x = 3 (außer y = 4), zählt jede Frage */
function counted() {
  const asked = { cost: 0, step: 0 };
  const grid: Grid = {
    cost: () => (asked.cost++, 10),
    step: (_a: Square, b: Square) => (asked.step++, b[0] !== 3 || b[1] === 4),
  };
  return { grid, asked };
}

describe('rememberGrid: Merker für die Wegsuche', () => {
  it('liefert dieselben Wege wie ohne Merker', () => {
    const { grid } = counted();
    const box = boxOf([[0, 0]], 8);
    const plain = treeFrom([0, 0], box, grid, [6, 0]);
    const kept = treeFrom([0, 0], box, rememberGrid(grid), [6, 0]);
    expect(kept.to([6, 0])).toEqual(plain.to([6, 0]));
    expect(kept.cost([6, 0])).toBe(plain.cost([6, 0]));
  });

  it('fragt je Feld und Schritt einmal, auch über mehrere Suchen', () => {
    const { grid, asked } = counted();
    const memo = rememberGrid(grid);
    const box = boxOf([[0, 0]], 6);
    treeFrom([0, 0], box, memo);
    const once = { ...asked };
    treeFrom([0, 0], box, memo);
    treeFrom([0, 0], box, memo, [5, 5]);
    expect(asked).toEqual(once);
  });

  it('fragt Schritte über mehr als ein Feld jedes Mal', () => {
    const { grid, asked } = counted();
    const memo = rememberGrid(grid);
    expect(memo.step([0, 0], [3, 0])).toBe(false);
    expect(memo.step([0, 0], [3, 4])).toBe(true);
    memo.step([0, 0], [3, 0]);
    expect(asked.step).toBe(3);
  });

  it('cellId ist eindeutig bis CELL_REACH, auch für negative Felder', () => {
    const r = CELL_REACH - 1;
    const ids = [
      [0, 0],
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
      [r, -r],
      [-r, r],
      [r, r],
      [-r, -r],
    ].map(([x, y]) => cellId(x!, y!));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every(Number.isSafeInteger)).toBe(true);
  });
});
