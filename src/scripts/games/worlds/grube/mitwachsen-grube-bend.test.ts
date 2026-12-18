// Gleis der Grubenbahn auf dem Bogen (#175 Aufgabe D3): reine Teile ohne Welt – die Treppe der Runde als geschlossener
// Bogen (`bendLoop`), enge Gänge (kleinerer Bogen, Schienen nie über festen Feldern, Schwellen dort kürzer), der Notfall
// genau auf der Treppe (`stairLoop`) und der Bogen aus den Punkten der Mittellinie (`spotsCurve`). Ganze Welten prüfen
// mitwachsen-funkel.test.ts und der Guard mitwachsen-bogen-guard.test.ts
import { describe, expect, it } from 'vitest';
import { tightest } from '../../../../lib/games/bend';
import { RAIL_HALF } from '../../../../lib/games/rail-fine';
import type { Point } from '../../../../data/games/mitwachsen';
import { GRUBE_GAUGE, SPOT_STEP, bendLoop, spotsCurve, stairLoop, type LoopGround } from './mitwachsen-grube-bend';

const keyOf = ([x, y]: readonly [number, number]) => `${x},${y}`;

/**
 * Eine rechteckige Runde `w` × `h` Felder, vom Sitz (`seat` Felder nach der linken oberen Ecke auf der oberen Reihe)
 * im Uhrzeigersinn einmal herum zurück zum Sitz
 */
function ring(w: number, h: number, seat = 5): Point[] {
  const t: Point[] = [];
  for (let x = 0; x < w; x++) t.push([x, 0]);
  for (let y = 1; y < h; y++) t.push([w - 1, y]);
  for (let x = w - 2; x >= 0; x--) t.push([x, h - 1]);
  for (let y = h - 2; y >= 1; y--) t.push([0, y]);
  return [...t.slice(seat), ...t.slice(0, seat), t[seat]!];
}

/** Boden: die Felder der Runde und `room` Felder ringsum frei, eben; fest ist das gerade Stück um den Sitz */
function ground(g: readonly Point[], room = 1, over: Partial<LoopGround> = {}): LoopGround {
  const near = (x: number, y: number) => g.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= room);
  return {
    fixed: (i) => i <= 2 || i >= g.length - 3,
    free: near,
    foot: near,
    h: () => 1,
    ...over,
  };
}

describe('bendLoop: die Runde der Grubenbahn als geschlossener Bogen', () => {
  it('geschlossen am Sitz, ohne Knick; Felder je ein Schritt, jedes einmal; das Stück am Halt genau gerade', () => {
    const g = ring(24, 14);
    const lay = bendLoop(g, ground(g))!;
    expect(lay.path[0]).toEqual(g[0]);
    expect(lay.path.at(-1)).toEqual(g[0]);
    lay.path
      .slice(1)
      .forEach((p, i) => expect(Math.abs(p[0] - lay.path[i]![0]) + Math.abs(p[1] - lay.path[i]![1])).toBe(1));
    expect(new Set(lay.path.slice(1).map(keyOf)).size).toBe(lay.path.length - 1);
    // am Sitz läuft der Bogen gerade hinaus und gerade wieder herein: derselbe Kurs, kein Knick beim Schließen
    const [a, b] = [lay.curve.at(0), lay.curve.at(lay.curve.length)];
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1e-9);
    expect(Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)))).toBeLessThan(1e-9);
    for (const spots of lay.spots.slice(0, 2)) for (const [, y] of spots) expect(y).toBe(0);
    // mit einem Feld Platz ringsum rundet es die Ecken weit (nie enger als ein Feld)
    expect(tightest(lay.curve)).toBeGreaterThan(1);
  });

  it('Punkte der Mittellinie je Feld ohne Lücke, das letzte Feld bis zur Mitte des Sitzes; feines Gleis auf fast jedem Feld', () => {
    const g = ring(20, 12);
    const lay = bendLoop(g, ground(g))!;
    const cells = lay.path.slice(0, -1);
    expect(lay.spots.length).toBe(cells.length);
    expect(lay.fine.length).toBe(cells.length);
    const all = lay.spots.flat();
    all
      .slice(1)
      .forEach(([x, y], i) => expect(Math.hypot(x - all[i]![0], y - all[i]![1])).toBeLessThan(SPOT_STEP * 1.5));
    expect(all[0]).toEqual([g[0]![0], g[0]![1]]);
    expect(all.at(-1)).toEqual([g[0]![0], g[0]![1]]);
    expect(lay.fine.filter((f) => f.length).length).toBeGreaterThan(cells.length * 0.9);
    // Schienen (Schicht 1) und Schwellen (0), glatt auf dem Bogen (#188 F2)
    const layers = new Set(lay.fine.flat().map((f) => f.kind));
    expect(layers).toEqual(new Set([0, 1]));
  });

  it('im engen Gang (nur die Treppe frei): Bogen enger, nie über ein festes Feld, Schienen nie darüber', () => {
    const g = ring(24, 14);
    const wide = bendLoop(g, ground(g))!;
    const only = new Set(g.map(keyOf));
    const tight = bendLoop(g, ground(g, 0, { foot: (x, y) => only.has(`${x},${y}`) }))!;
    expect(tightest(tight.curve)).toBeLessThan(tightest(wide.curve));
    // wie es liegt (`LoopLay.how`): mit Platz rund aus Schrägen und Bögen, im engen Gang der Notfall (geglättet)
    expect(wide.how).toBe('slant');
    expect(tight.how).toBe('smooth');
    expect(tight.path.every((p) => only.has(keyOf(p)))).toBe(true);
    expect(tightest(tight.curve)).toBeGreaterThanOrEqual(0.3); // nie ein Haken
    // Schienen und Schwellen nur über Feldern der Runde: Über einem festen Feld enden die Schwellen kürzer
    for (const [i, boxes] of tight.fine.entries()) {
      const [cx, cy] = tight.path[i]!;
      for (const { pts, kind } of boxes) {
        // jede Ecke jedes Vierecks des glatten Stücks: über einem Feld der Runde oder (nur Schienen) höchstens um ihre
        // halbe Breite daneben. Die Regeln prüfen die Mittellinie der Schienen (`railMarks`); im engen Bogen darf ihr Rand
        // so weit über die Ecke eines Nachbarn ragen, Schwellen enden dort genau an der Kante
        const reach = kind ? RAIL_HALF + 1e-6 : 1e-6;
        for (let v = 0; v < pts.length; v += 3) {
          const [x, y] = [cx - 0.5 + pts[v]!, cy - 0.5 + pts[v + 1]!];
          let best = Infinity;
          for (const k of only) {
            const [ox, oy] = k.split(',').map(Number) as [number, number];
            best = Math.min(best, Math.hypot(Math.max(0, Math.abs(x - ox) - 0.5), Math.max(0, Math.abs(y - oy) - 0.5)));
          }
          expect(best, `Gleis (${kind}) bei ${x.toFixed(3)},${y.toFixed(3)}`).toBeLessThanOrEqual(reach);
        }
      }
    }
  });

  it('wo der Boden anders hoch ist, bleibt der Bogen auf der Treppe; ohne Treppe nichts', () => {
    const g = ring(20, 12);
    const on = new Set(g.map(keyOf));
    const lay = bendLoop(g, ground(g, 1, { h: (x, y) => (on.has(`${x},${y}`) ? 1 : 2) }))!;
    expect(lay.path.every((p) => on.has(keyOf(p)))).toBe(true);
    expect(bendLoop(g.slice(0, 2), ground(g))).toBeUndefined();
  });

  it('der Notfall: genau auf der Treppe, je Feld die Mitte, das letzte dazu die des Sitzes', () => {
    const g = ring(10, 6);
    const lay = stairLoop(g, ground(g));
    expect(lay.path).toEqual(g);
    expect(lay.how).toBe('stair');
    expect(lay.spots[0]).toEqual([[g[0]![0], g[0]![1]]]);
    expect(lay.spots.at(-1)).toEqual([
      [g.at(-2)![0], g.at(-2)![1]],
      [g[0]![0], g[0]![1]],
    ]);
    expect(lay.fine.some((f) => f.length)).toBe(true);
    expect(tightest(lay.curve)).toBeGreaterThanOrEqual(0.3);
  });
});

describe('spotsCurve: der Bogen aus den Punkten der Mittellinie', () => {
  it('folgt dem gelegten Bogen genau, vom Sitz einmal herum zurück; je Feld die Stelle darauf, nie abnehmend', () => {
    const g = ring(24, 14);
    const lay = bendLoop(g, ground(g))!;
    const { curve, arcs } = spotsCurve(lay.spots)!;
    expect(Math.abs(curve.length - lay.curve.length)).toBeLessThan(0.05);
    for (let s = 0; s <= curve.length; s += 0.5) {
      const p = curve.at(s);
      const q = lay.curve.at((s * lay.curve.length) / curve.length);
      expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(0.05);
    }
    expect(arcs.length).toBe(lay.path.length);
    expect(arcs[0]).toBe(0);
    expect(arcs.at(-1)).toBeCloseTo(curve.length);
    arcs.slice(1).forEach((a, i) => expect(a).toBeGreaterThanOrEqual(arcs[i]!));
  });

  it('ohne Punkte kein Bogen; Felder ohne Punkte (der Bogen streift nur ihre Ecke) zählen mit', () => {
    expect(spotsCurve([])).toBeUndefined();
    expect(spotsCurve([[]])).toBeUndefined();
    expect(spotsCurve([[[0, 0]]])).toBeUndefined(); // ein Punkt allein, zurück zu ihm: kein Weg
    const three = spotsCurve([[[0, 0]], [], [[4, 0]], [[4, 4]]])!;
    expect(three.arcs.length).toBe(5);
    three.arcs.slice(1).forEach((a, i) => expect(a).toBeGreaterThanOrEqual(three.arcs[i]!)); // nie abnehmend
    expect(three.curve.length).toBeGreaterThan(8);
    expect(three.curve.length).toBeLessThan(4 + 4 + Math.hypot(4, 4));
  });

  it('die Spur des schmalen Gleises: schmaler als die der Höhlenbahn, zwei Schwellen je Feld', () => {
    expect(GRUBE_GAUGE.gauge).toBeLessThan(0.3125);
    expect(GRUBE_GAUGE.sleeper.every).toBe(0.5);
    expect(GRUBE_GAUGE.sleeper.half).toBeLessThan(0.44);
  });
});
