import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { GROTTE } from '../../../../data/games/worlds/hoehle/mitwachsen-grotte';
import {
  GATE_BACK,
  LEG_STRAIGHT,
  PLAN_LAY,
  PLAN_REACH,
  TURN_WIDTH,
  laneMarks,
  lanePlan,
  laneSide,
} from './mitwachsen-lane';
import { tightest } from '../../../../lib/games/bend';
import { slantLine } from '../../../../lib/games/bend-slant';
import { seedChunks, seedRange, seedsFor, wideSeeds } from '../../test-worlds';
import { zone } from './mitwachsen-grotte';

const { rx, ry } = GROTTE.shape;
const key = ([a, o]: Point) => `${a},${o}`;
const cheb = (p: Point, q: Point) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));

/** Boden einer Ellipse wie die Grotte, der Rand mit `wave` Feldern Welle nach innen (je Reihe anders) */
const ellipse =
  (wave: (u: number, v: number) => number) =>
  (u: number, v: number): boolean =>
    (u / rx) ** 2 + (v / ry) ** 2 < 1 - wave(u, v);
const SHAPES = {
  glatt: ellipse(() => 0),
  wellig: ellipse((u, v) => 0.04 + 0.04 * Math.sin(v * 1.7 + u * 0.3)),
  zackig: ellipse((u, v) => ((((u * 7 + v * 13) % 5) + 5) % 5) * 0.016), // springt von Reihe zu Reihe
};

/**
 * Was am geplanten Bogen des Gleises nicht stimmt (leer: alles gut): wie das Paket der Grubenbahn ihn legt (fest am Halt
 * und durch die Tore, ohne Hindernisse), nie enger als `least` Felder, jedes Feld darunter Gleis, Platz daneben oder
 * (im Gang) Nachbar: Die Grotte hält es frei
 */
function lineProblems(plan: ReturnType<typeof lanePlan>, side: 1 | -1, least: number): string[] {
  const { track, gang } = plan;
  const n = track.length;
  const { seat, fixed } = PLAN_LAY;
  const g = [...track.slice(seat), ...track.slice(0, seat), track[seat]!];
  const pins = new Set([gang[0] - 1, gang[0], gang[0] + 1, gang[1] - 1, gang[1], gang[1] + 1]);
  const laid = slantLine(
    g,
    () => [],
    (i) => {
      const t = i === g.length - 1 ? seat : (i + seat) % n;
      return (t >= fixed[0] && t <= fixed[1]) || pins.has(t);
    },
  );
  if (!laid) return ['kein Bogen'];
  const bad: string[] = [];
  if (tightest(laid.curve) < least) bad.push(`Bogen ${tightest(laid.curve).toFixed(2)}`);
  const marks = laneMarks(plan).at;
  const uv = ([a, o]: readonly [number, number]) => `${side * a},${o - ry}`;
  const off = laid.path.filter((p) => {
    const m = marks.get(uv(p));
    return !m || m.part === 'fence';
  });
  if (off.length) bad.push(`Bogen über ${off.slice(0, 3).map(key).join(' ')}`);
  return bad;
}

describe('Schleife der Grubenbahn (Plan)', () => {
  it('Daten wie im Konzept: Halt bei quer 16, Feld 25 bis 36; Zaun zwei Felder vom Gang; Kristallhalle Radius 10', () => {
    const { stop, gang, fence, leg, turn } = GROTTE.grube;
    expect([stop.across, stop.out, stop.out + stop.long - 1]).toEqual([16, 25, 36]);
    expect(fence - gang).toBe(2);
    // der Hinweg seit #197 H3 7,5 statt 6 Felder innerhalb des Rands: 6 Felder vom Gang, Platz für zwei Bögen von 3
    // Feldern in der Kehre und für das Gleis, das schräg über die Stufen läuft, ohne an den Zaun zu stoßen
    expect([gang, fence, leg, turn]).toEqual([1.5, 3.5, 7.5, 74]);
    expect(leg - gang).toBe(TURN_WIDTH);
    expect(GROTTE.hall.r).toBe(10);
  });

  for (const [name, floorAt] of Object.entries(SHAPES))
    for (const side of [1, -1] as const)
      it(`${name}, Seite ${side}: geschlossen, nie schräg, kein Feld doppelt, der Gang endet ${GROTTE.grube.open} Felder vor dem Halt, Hinweg fern vom Gang, alles im Boden`, () => {
        const plan = lanePlan(side, floorAt);
        const { track, gang } = plan;
        const n = track.length;
        const bad: string[] = [];
        if (n < 140 || n > 170) bad.push(`${n} Felder`);
        if (new Set(track.map(key)).size !== n) bad.push('Feld doppelt');
        track.forEach((p, i) => {
          if (
            cheb(p, track[(i + 1) % n]!) !== 1 ||
            (p[0] !== track[(i + 1) % n]![0] && p[1] !== track[(i + 1) % n]![1])
          )
            bad.push(`Sprung bei ${i}`);
          if (!floorAt(side * p[0], p[1] - ry)) bad.push(`${key(p)} im Fels`);
        });
        if (gang[1] !== n - 1 - GROTTE.grube.open || gang[0] <= GROTTE.grube.stop.long)
          bad.push(`Gang ${gang.join('–')}`);
        // der offene Hinweg hält mindestens drei Felder Abstand vom Gang (dazwischen Zaun und Luft)
        const inGang = track.slice(gang[0], gang[1] + 1);
        const legs = track.slice(GROTTE.grube.stop.long, gang[0] - 6);
        const close = legs.filter((p) => inGang.some((q) => cheb(p, q) < 3));
        if (close.length) bad.push(`Hinweg nah am Gang: ${close.slice(0, 2).map(key).join(' ')}`);
        // Nachbarn und Zaun: nie auf dem Gleis, der Zaun zwei Felder vom Gang
        const onTrack = new Set(track.map(key));
        if ([...plan.sides, ...plan.fence].some((p) => onTrack.has(key(p))))
          bad.push('Zaun oder Nachbar auf dem Gleis');
        // der Zaun gleich neben den Nachbarn des Gangs, mindestens zwei Felder vom Gang (wo er gerade läuft genau zwei;
        // wo das Gleis abbiegt, ist der Gang breiter, #197 H3), nie auf dem Platz des Gleises
        const sideSet = new Set(plan.sides.map(key));
        const reach = new Set(plan.reach.map(key));
        if (plan.fence.some((p) => Math.min(...inGang.map((q) => cheb(p, q))) < 2))
          bad.push('Zaun näher als zwei Felder am Gang');
        if (
          plan.fence.some(
            (p) => ![-1, 0, 1].some((dO) => [-1, 0, 1].some((da) => sideSet.has(key([p[0] + da, p[1] + dO])))),
          )
        )
          bad.push('Zaun nicht neben dem Gang');
        if (plan.fence.some((p) => reach.has(key(p))) || plan.reach.some((p) => onTrack.has(key(p))))
          bad.push('Zaun oder Gleis auf dem Platz des Gleises');
        if (plan.platform.length !== GROTTE.grube.stop.long * GROTTE.grube.stop.wide) bad.push('Bahnsteig');
        // nur die beiden Enden des Gangs (die Tore) liegen neben offenem Gleis
        const openCells = [...track.slice(0, gang[0]), ...track.slice(gang[1] + 1)];
        const touching = inGang
          .slice(1, -1)
          .filter((p) => openCells.some((q) => cheb(p, q) === 1 && (p[0] === q[0] || p[1] === q[1])));
        if (touching.length) bad.push(`Gang neben offenem Gleis: ${touching.map(key).join(' ')}`);
        expect(bad.slice(0, 5)).toEqual([]);
      });

  for (const [name, floorAt] of Object.entries(SHAPES))
    for (const side of [1, -1] as const)
      it(`${name}, Seite ${side}: Platz für runde Ecken (#197 H3): Kehre mindestens ${TURN_WIDTH} breit, Tor am Eingang auf dem geraden Hinweg, der geplante Bogen nie unter 2,5 Feldern, ringsum frei`, () => {
        const plan = lanePlan(side, floorAt);
        const { track, gang } = plan;
        const bad: string[] = [];
        // die Kehre: vom Ende des Hinwegs (`GATE_BACK` Felder hinter dem Tor) quer an die Wand, mindestens `TURN_WIDTH`
        const corner = gang[0] + GATE_BACK;
        const { turn } = GROTTE.grube;
        if (track[corner]![1] !== turn || track[corner - 1]![1] !== turn - 1 || track[corner + 1]![1] !== turn)
          bad.push(`Kehre bei ${key(track[corner]!)}`);
        const wall = track.slice(corner).find((p, k) => k > 0 && p[1] !== turn)!;
        if (Math.abs(wall[0] - track[corner]![0]) < TURN_WIDTH) bad.push('Kehre zu schmal');
        // die letzten `LEG_STRAIGHT` Reihen des Hinwegs gerade, das Tor am Eingang und das Feld davor darauf
        const legEnd = track.slice(corner - LEG_STRAIGHT, corner + 1);
        if (legEnd.some((p) => p[0] !== track[corner]![0])) bad.push('Hinweg vor der Kehre nicht gerade');
        bad.push(...lineProblems(plan, side, 2.5));
        if (PLAN_REACH.open < 1.5 || PLAN_REACH.gang < 1.3) bad.push('zu wenig Platz');
        expect(bad).toEqual([]);
      });

  /**
   * Seeds, über die der Plan mit dem echten Rand der Grotte geprüft wird (im tiefen Lauf alle, die das Spiel vergibt:
   * 1–900 und `wideSeeds`, je beide Seiten, auch die, die das Spiel für den Seed nicht nimmt), sonst die Beispiel- und
   * Regressions-Seeds und die engsten gemessenen. Gemessen ab 2,49, nur Seed 334 auf Seite 1 (dort nimmt das Spiel
   * Seite −1 mit 3,0) mit 2,00: ein Bogen von 2 Feldern, den `tightest` je nach Lage mit 1,9 bis 2,0 misst. Darum
   * `PLAN_LEAST`: nie unter `ROUND_NARROW`
   */
  const PLAN_LEAST = 1.9;
  const PLAN_SEEDS = seedsFor([...seedRange(1, 900), ...wideSeeds(42)], [1, 7, 42, 2026, 123456, 213, 892]);
  it.each(seedChunks(PLAN_SEEDS, 150))(
    'Seeds $label, mit dem echten Rand der Grotte: der geplante Bogen nie unter 2 Feldern und ganz auf dem, was frei bleibt (#197 H3)',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds)
        for (const side of [1, -1] as const) {
          const plan = lanePlan(side, (u, v) => zone(seed, u, v) === 'floor');
          bad.push(...lineProblems(plan, side, PLAN_LEAST).map((m) => `Seed ${seed}, Seite ${side}: ${m}`));
        }
      expect(bad.slice(0, 5)).toEqual([]);
    },
  );

  it('Seite: gespiegelt nur, wenn u+ nach Süden zur Kamera zeigt', () => {
    const site = (ax: number, ay: number) => ({
      at: (u: number, v: number): Point => [ax * u - ay * v, ay * u + ax * v],
    });
    expect([site(0, -1), site(1, 0), site(-1, 0), site(0, 1)].map(laneSide)).toEqual([1, 1, 1, -1]);
  });
});
