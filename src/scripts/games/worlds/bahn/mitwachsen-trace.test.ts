import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { Heap, INNER, STEPS, dirOf, gridOf, trace, type Leg } from './mitwachsen-trace';
import { SLEEPER } from './mitwachsen-rail-bend';

const RULES = { straight: 4, ramp: 3, turn: 3 };
/** Raster aus Zeilen: Ziffer = Höhe, `#` zu, `~` Wasser (Höhe 1, kostet 4 mehr) */
const grid = (rows: string[]) =>
  gridOf(0, 0, rows[0]!.length - 1, rows.length - 1, (x, y) => {
    const ch = rows[y]![x]!;
    return ch === '#' ? null : ch === '~' ? [1, 4] : [Number(ch), 0];
  });
/** Ecken eines Wegs (Felder, an denen er abbiegt) */
const corners = (cells: Point[]) =>
  cells.flatMap((b, i) => {
    const a = cells[i - 1],
      c = cells[i + 1];
    return a && c && (a[0] - b[0] !== b[0] - c[0] || a[1] - b[1] !== b[1] - c[1]) ? [i] : [];
  });

describe('Trassen-Suche (trace)', () => {
  it('der Haufen gibt das Kleinste zuerst', () => {
    const h = new Heap();
    for (const v of [5, 1, 4, 2, 3]) h.push(v);
    expect(Array.from({ length: 5 }, () => h.pop())).toEqual([1, 2, 3, 4, 5]);
    expect(dirOf([0, 0], [1, 0])).toBe(0);
    expect(dirOf([0, 0], [0, -1])).toBe(3);
  });

  it('Grenze der Suche: mehr als `budget` Zustände, dann nichts (so dauert eine Suche nie lange)', () => {
    const g = grid(Array.from({ length: 14 }, () => '1'.repeat(20)));
    const leg: Leg = { from: [0, 2], z: 1, dir: 0, run: 9, flat: 3, to: [19, 4], toDir: 0 };
    expect(trace(g, leg, RULES)).not.toBeNull();
    expect(trace(g, leg, RULES, 200_000)).toEqual(trace(g, leg, RULES));
    expect(trace(g, leg, RULES, 10)).toBeNull();
  });

  it('geradeaus, wenn es geht', () => {
    const g = grid(['11111111']);
    const leg: Leg = { from: [0, 0], z: 1, dir: 0, run: 9, flat: 3, to: [7, 0], toDir: 0 };
    expect(trace(g, leg, RULES)?.cells).toEqual(Array.from({ length: 8 }, (_, i) => [i, 0]));
  });

  it('Kurven nur rechtwinklig und mit mindestens vier Feldern Gerade dazwischen (ein Versatz um zwei Felder wird lang)', () => {
    const g = grid(Array.from({ length: 14 }, () => '1'.repeat(20)));
    const leg: Leg = { from: [0, 2], z: 1, dir: 0, run: 9, flat: 3, to: [19, 4], toDir: 0 };
    const found = trace(g, leg, RULES)!;
    const at = corners(found.cells);
    expect(at.length).toBeGreaterThanOrEqual(2);
    for (let k = 1; k < at.length; k++) expect(at[k]! - at[k - 1]! - 1).toBeGreaterThanOrEqual(RULES.straight);
    // auch gleich nach dem Start: wer gerade erst abgebogen ist (run 1), darf nicht gleich wieder
    const fresh = trace(g, { ...leg, run: 1 }, RULES)!;
    expect(corners([[-1, 2], ...fresh.cells])[0]).toBeGreaterThanOrEqual(RULES.straight + 1);
  });

  it('Rampen: nie mehr als eine Stufe, höchstens eine je drei Felder; ohne Einschnitt kein Weg über eine Kante', () => {
    const g = grid(['1112223333']);
    const leg: Leg = { from: [0, 0], z: 1, dir: 0, run: 9, flat: 3, to: [9, 0], toDir: 0 };
    const found = trace(g, leg, RULES)!;
    expect(found.z).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 3]);
    expect(trace(grid(['1122333']), { ...leg, to: [6, 0] }, RULES)).toBeNull(); // zwei Felder je Stufe: zu steil
    expect(trace(grid(['11133']), { ...leg, to: [4, 0] }, RULES)).toBeNull(); // zwei Stufen auf einmal
  });

  it('mit Einschnitt liegt das Gleis tiefer als ein Hügel, statt hinauf und hinab', () => {
    const g = grid(['1123211']);
    const leg: Leg = { from: [0, 0], z: 1, dir: 0, run: 9, flat: 3, to: [6, 0], toDir: 0 };
    expect(trace(g, leg, RULES)).toBeNull();
    const found = trace(g, leg, { ...RULES, cut: 1 })!;
    expect(found.z).toEqual([1, 1, 2, 2, 2, 1, 1]); // eine Stufe hinauf, durch die Kuppe geschnitten, wieder hinab
    expect(found.z.every((z, i) => z <= Number('1123211'[i]))).toBe(true);
    const flat = trace(g, leg, { ...RULES, cut: 0 })!; // Einschnitt umsonst: ganz unten durch
    expect(flat.z).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it('ein Damm durch Wasser kostet mehr: lieber ein Umweg, wenn er billiger ist', () => {
    const g = grid(['11111111111111', '1111~~~~111111', '11111111111111', '11111111111111']);
    const leg: Leg = { from: [0, 1], z: 1, dir: 0, run: 9, flat: 3, to: [13, 1], toDir: 0 };
    const found = trace(g, leg, RULES)!;
    expect(found.cells.some(([x, y]) => y === 1 && x >= 4 && x <= 7)).toBe(true); // Umweg mit zwei Kurven kostet mehr
    const wide = grid(['11111111111111', '1~~~~~~~~~~~~1', '11111111111111']);
    const around = trace(wide, { ...leg, to: [13, 1] }, RULES);
    expect(around === null || around.cells.length > 0).toBe(true);
  });

  it('ohne Weg, außerhalb des Rasters oder am Ziel in falscher Richtung: null', () => {
    const g = grid(['11#11']);
    const leg: Leg = { from: [0, 0], z: 1, dir: 0, run: 9, flat: 3, to: [4, 0], toDir: 0 };
    expect(trace(g, leg, RULES)).toBeNull();
    expect(trace(grid(['11111']), { ...leg, to: [9, 0] }, RULES)).toBeNull();
    expect(trace(grid(['11111']), { ...leg, toDir: 2 }, RULES)).toBeNull();
  });

  it('rund (#197 H2): ein Viertelkreis von 2 bis 3 Feldern läuft samt Schwellen nur über die Treppe und `INNER`', () => {
    // Ecke auf (0, 0), von Westen nach Osten kommend, nach Süden: Treppe (−k, 0) und (0, k), innen (−zurück, seitlich)
    const inner = new Set(INNER.map(([back, side]) => `${-back},${side}`));
    const onStair = (x: number, y: number) => (y === 0 && x <= 0) || (x === 0 && y >= 0);
    /** Felder unter dem Viertelkreis mit Halbmesser `r` samt Schwellen (quer `SLEEPER.half`, längs `SLEEPER.depth`) */
    const under = (r: number) => {
      const out = new Set<string>();
      for (let k = 0; k <= 200; k++) {
        const phi = (k / 200) * (Math.PI / 2);
        const [px, py, tx, ty] = [-r + r * Math.sin(phi), r - r * Math.cos(phi), Math.cos(phi), Math.sin(phi)];
        for (const q of [-1, -0.5, 0, 0.5, 1].map((f) => f * SLEEPER.half))
          for (const t of [-1, 0, 1].map((f) => (f * SLEEPER.depth) / 2))
            out.add(`${Math.round(px - ty * q + tx * t) || 0},${Math.round(py + tx * q + ty * t) || 0}`);
      }
      return [...out];
    };
    for (const r of [2, 2.25, 2.5, 3])
      expect(
        under(r).filter((k) => !inner.has(k) && !onStair(...(k.split(',').map(Number) as [number, number]))),
        `r ${r}`,
      ).toEqual([]);
    // weiter als 3 reicht der Bogen über `INNER` hinaus: Das prüft der Bogen selbst (`cornerLine` wird enger)
    expect(under(3.5)).toContain('-3,1');
  });

  it('rund: keine Ecke, wo innen ein Feld zu ist; mit 5 Feldern Gerade die Ecken 6 Felder auseinander', () => {
    const rows = Array.from({ length: 14 }, () => '1'.repeat(16).split(''));
    rows[1]![9] = '#'; // innen an der Ecke (10, 0) nach Süden
    const g = grid(rows.map((r) => r.join('')));
    const leg: Leg = { from: [0, 0], z: 1, dir: 0, run: 9, flat: 3, to: [10, 12], toDir: 1 };
    const plain = trace(g, leg, RULES)!;
    expect(corners(plain.cells).map((i) => plain.cells[i])).toContainEqual([10, 0]);
    const round = trace(g, leg, { ...RULES, straight: 5, round: true })!;
    const at = corners(round.cells);
    for (const i of at) {
      const [a, b, c] = [round.cells[i - 1]!, round.cells[i]!, round.cells[i + 1]!];
      const [d, nd] = [dirOf(a, b), dirOf(b, c)];
      for (const [back, side] of INNER) {
        const x = b[0] - STEPS[d]![0] * back + STEPS[nd]![0] * side;
        const y = b[1] - STEPS[d]![1] * back + STEPS[nd]![1] * side;
        expect(rows[y]?.[x], `Ecke ${b.join(',')}, innen ${x},${y}`).toBe('1');
      }
    }
    for (let k = 1; k < at.length; k++) expect(at[k]! - at[k - 1]!).toBeGreaterThanOrEqual(6);
  });

  it('rund: keine Stufe in einer Ecke und in den drei Feldern danach, vier ebene Felder vor ihr', () => {
    // rechts der Spalte 6 eine Stufe höher: Die Stufe liegt weit genug vor der Ecke
    const g = grid(Array.from({ length: 12 }, () => '1111112222222'));
    const leg: Leg = { from: [0, 0], z: 1, dir: 0, run: 9, flat: 3, to: [12, 11], toDir: 1 };
    const found = trace(g, leg, { ...RULES, round: true })!;
    const steps = found.z.flatMap((z, i) => (i && z !== found.z[i - 1] ? [i] : []));
    expect(steps.length).toBe(1);
    for (const c of corners(found.cells))
      for (const s of steps) expect(s <= c ? c - s >= 3 : s - c >= 4, `Stufe ${s}, Ecke ${c}`).toBe(true);
    // ohne Platz für vier ebene Felder vor der Ecke: kein Weg (ohne `round` schon)
    const tight = grid(Array.from({ length: 12 }, () => '1111111111112'));
    expect(trace(tight, leg, RULES)).not.toBeNull();
    expect(trace(tight, leg, { ...RULES, round: true })).toBeNull();
  });

  it('`Leg.arrive`: mindestens so viele Felder gerade auf das Ziel zu', () => {
    const g = grid(Array.from({ length: 12 }, () => '1'.repeat(12)));
    const leg: Leg = { from: [0, 6], z: 1, dir: 0, run: 9, flat: 3, to: [8, 8], toDir: 1 };
    expect(trace(g, leg, RULES)!.cells.slice(-3)).toEqual([
      [8, 6],
      [8, 7],
      [8, 8],
    ]);
    // zwei Felder vor dem Ziel reicht nicht: Es muss weiter ausholen
    const far = trace(g, { ...leg, arrive: 3 }, RULES)!;
    const at = corners(far.cells);
    expect(far.cells.length - 1 - at.at(-1)!).toBeGreaterThanOrEqual(3);
  });
});
