// Gerader Anlauf auf einen Halt (bend-arrive.ts, #197 H1)
import { describe, expect, it } from 'vitest';
import { ARRIVE_FIT, arriveStraight } from './bend-arrive';
import { type Square } from './bend';

/** Weg über freies Feld: erst waagerecht, dann senkrecht zum Ziel (wie eine Wegsuche, die spät abbiegt) */
const lWay =
  (start: Square) =>
  (goal: Square): Square[] => {
    const out: Square[] = [];
    for (let x = start[0]; x !== goal[0]; x += Math.sign(goal[0] - x)) out.push([x, start[1]]);
    for (let y = start[1]; y !== goal[1]; y += Math.sign(goal[1] - y)) out.push([goal[0], y]);
    out.push(goal);
    return out;
  };
const free = () => true;

describe('arriveStraight', () => {
  it('die letzten n Felder liegen gerade, aus der Richtung, aus der der Weg kommt; davor der Weg zum Anfang des Anlaufs', () => {
    // der Weg kommt von links und biegt erst auf dem letzten Feld nach unten: Der Anlauf kommt von links
    const way = arriveStraight(lWay([0, 0]), [10, 1], 3, 6, free);
    expect(way.at(-1)).toEqual([10, 1]);
    expect(way.slice(-4)).toEqual([
      [7, 1],
      [8, 1],
      [9, 1],
      [10, 1],
    ]);
    expect(way[0]).toEqual([0, 0]);
    // Feld für Feld, je ein Nachbar (auch schräg)
    for (let i = 1; i < way.length; i++)
      expect(Math.max(Math.abs(way[i]![0] - way[i - 1]![0]), Math.abs(way[i]![1] - way[i - 1]![1]))).toBe(1);
  });

  it('schräg, wenn der Weg schräg kommt; über beide Ecken daneben muss es gehen', () => {
    const diag = (goal: Square): Square[] =>
      Array.from({ length: goal[0] + 1 }, (_, i): Square => [i, Math.round((i * goal[1]) / Math.max(1, goal[0]))]);
    const way = arriveStraight(diag, [8, 8], 2, 6, free);
    expect(way.slice(-3)).toEqual([
      [6, 6],
      [7, 7],
      [8, 8],
    ]);
    // ist eine Ecke neben dem schrägen Anlauf zu, dann nicht schräg (die nächstbeste Richtung, die passt)
    const corner = (_: Square | undefined, b: Square) => !(b[0] === 7 && b[1] === 6);
    const other = arriveStraight(diag, [8, 8], 2, 6, corner);
    expect(other.slice(-3)).not.toEqual(way.slice(-3));
    expect(other.slice(-3).some(([x, y]) => x === 7 && y === 6)).toBe(false);
  });

  it('leer, wenn kein Anlauf passt: zu kurzer Weg, Anlauf versperrt, nur Richtungen gegen den Weg oder kein Weg dorthin', () => {
    expect(arriveStraight(lWay([8, 1]), [10, 1], 3, 6, free)).toEqual([]);
    // jede Richtung, die passt, ist versperrt
    expect(arriveStraight(lWay([0, 1]), [10, 1], 3, 6, (_, b) => b[0] >= 10 || b[0] < 6)).toEqual([]);
    // der Weg zum Anfang des Anlaufs fehlt
    const once = lWay([0, 1]);
    const none = (goal: Square) => (goal[0] === 10 ? once(goal) : []);
    expect(arriveStraight(none, [10, 1], 3, 6, free)).toEqual([]);
    expect(ARRIVE_FIT).toBeGreaterThan(0);
  });
});
