import { describe, expect, it } from 'vitest';
import { CLOCK, LANTERNS, PLAN, STEP, canStep, cellAt, ceilingOf, floorAt, parsePlan, reachable } from './gang-plan';

const plan = parsePlan();
const floors = () => {
  const out: [number, number][] = [];
  for (let y = 0; y < plan.h; y++) for (let x = 0; x < plan.w; x++) if (!cellAt(plan, x, y).wall) out.push([x, y]);
  return out;
};

describe('Test-Gang: Plan', () => {
  it('ist 20 × 20 Felder groß, jede Zeile gleich lang, außen Wand', () => {
    expect(plan.w).toBe(20);
    expect(plan.h).toBe(20);
    expect(PLAN.every((r) => r.length === 20)).toBe(true);
    for (let i = 0; i < 20; i++) {
      for (const [x, y] of [
        [i, 0],
        [i, 19],
        [0, i],
        [19, i],
      ] as const)
        expect(cellAt(plan, x, y).wall).toBe(true);
    }
    expect(cellAt(plan, -1, 5).wall).toBe(true);
    expect(cellAt(plan, 5, 25).wall).toBe(true);
  });

  it('jedes Boden-Feld ist vom Start aus erreichbar (außer dem Platz des Wesens)', () => {
    const seen = reachable(plan);
    for (const [x, y] of floors())
      expect(seen.has(`${x},${y}`), `${x},${y}`).toBe(x !== plan.being.x || y !== plan.being.y);
  });

  it('Gänge sind mindestens 2 Felder breit: jedes Boden-Feld liegt in einem freien Quadrat von 2 × 2', () => {
    const free = (x: number, y: number) => !cellAt(plan, x, y).wall;
    for (const [x, y] of floors()) {
      const ok = [
        [0, 0],
        [-1, 0],
        [0, -1],
        [-1, -1],
      ].some(
        ([dx, dy]) =>
          free(x + dx!, y + dy!) &&
          free(x + dx! + 1, y + dy!) &&
          free(x + dx!, y + dy! + 1) &&
          free(x + dx! + 1, y + dy! + 1),
      );
      expect(ok, `${x},${y}`).toBe(true);
    }
  });

  it('hat eine Rampe der Höhe 1, eine Kammer von mindestens 4 × 4 und das Wesen in ihr', () => {
    const ramps = floors().filter(([x, y]) => cellAt(plan, x, y).ramp);
    expect(ramps.length).toBe(2);
    for (const [x, y] of ramps) {
      const c = cellAt(plan, x, y);
      expect(c.ramp).toBe('e');
      expect(c.h).toBe(0.5);
      expect(cellAt(plan, x - 1, y).h).toBe(0);
      expect(cellAt(plan, x + 1, y).h).toBe(1);
    }
    const room = (x0: number, y0: number) =>
      [...Array(16).keys()].every((i) => !cellAt(plan, x0 + (i % 4), y0 + Math.floor(i / 4)).wall);
    expect(floors().some(([x, y]) => room(x, y))).toBe(true);
    expect(cellAt(plan, plan.being.x, plan.being.y)).toMatchObject({ wall: false, h: 1 });
    expect(plan.start).toEqual({ x: 2, y: 16, dir: 'n' });
    expect(plan.being).toEqual({ x: 12, y: 13, dir: 's' });
  });

  it('Sackgassen sind höchstens 4 Felder lang (Abzweig vom ersten Gang)', () => {
    // der Abzweig nach Osten in Reihe 9 und 10: vom Gang (x = 3) bis zur Wand
    let n = 0;
    while (!cellAt(plan, 4 + n, 9).wall) n++;
    expect(n).toBe(4);
  });

  it('Schritte: nie in eine Wand, nie mehr als eine halbe Stufe', () => {
    expect(canStep(plan, 2, 16, 'n')).toBe(true);
    expect(canStep(plan, 2, 16, 'w')).toBe(false);
    expect(canStep(plan, 9, 2, 'e')).toBe(true); // auf die Rampe
    expect(canStep(plan, 10, 2, 'e')).toBe(true); // hinauf
    const tall = parsePlan(['####', '#.^#', '####'], []);
    expect(canStep(tall, 1, 1, 'e')).toBe(false); // ganze Stufe ohne Rampe
    expect(canStep(plan, 0, 0, 'e')).toBe(false);
    expect(canStep(plan, 13, 13, 'w')).toBe(false); // nie auf das dösende Wesen
    expect(canStep(plan, 13, 13, 'e')).toBe(true);
  });

  it('Boden unter einem Punkt: auf der Rampe die Schräge, sonst die Höhe des Feldes', () => {
    expect(floorAt(plan, 9, 2)).toBe(0);
    expect(floorAt(plan, 10, 2)).toBeCloseTo(0.5);
    expect(floorAt(plan, 9.6, 2)).toBeCloseTo(0.1);
    expect(floorAt(plan, 10.4, 2)).toBeCloseTo(0.9);
    expect(floorAt(plan, 11, 2)).toBe(1);
    // auf dem Weg hinauf steigt der Boden nie ab und springt nie
    let last = 0;
    for (let x = 9; x <= 11; x += 0.05) {
      const z = floorAt(plan, x, 3);
      expect(z).toBeGreaterThanOrEqual(last - 1e-9);
      expect(z - last).toBeLessThan(0.06);
      last = z;
    }
  });

  it('Rampen steigen zum erhöhten Nachbarn, auch nach Norden; ohne ihn nach Norden', () => {
    const p = parsePlan(['###', '#^#', '#r#', '#.#', '###'], []);
    expect(cellAt(p, 1, 2).ramp).toBe('n');
    expect(floorAt(p, 1, 1.6)).toBeCloseTo(0.9);
    expect(cellAt(parsePlan(['###', '#r#', '###'], []), 1, 1).ramp).toBe('n');
  });

  it('Decke 2 Blöcke über dem Boden, über der Rampe über ihrem hohen Ende', () => {
    expect(ceilingOf(cellAt(plan, 2, 18))).toBe(2);
    expect(ceilingOf(cellAt(plan, 10, 2))).toBe(3);
    expect(ceilingOf(cellAt(plan, 12, 2))).toBe(3);
  });

  it('Laternen hängen an Wänden neben Boden-Feldern', () => {
    for (const l of LANTERNS) {
      expect(cellAt(plan, l.x, l.y).wall).toBe(false);
      expect(cellAt(plan, l.x + STEP[l.to][0], l.y + STEP[l.to][1]).wall).toBe(true);
    }
    expect(CLOCK).toEqual(['n', 'e', 's', 'w']);
  });

  it('leerer Plan: nichts, Start auf (0, 0)', () => {
    const p = parsePlan([], []);
    expect(p.w).toBe(0);
    expect(p.start).toEqual({ x: 0, y: 0, dir: 'n' });
  });
});
